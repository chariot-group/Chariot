import { of, lastValueFrom } from 'rxjs';
import {
  LAST_SEEN_WRITE_INTERVAL_MS,
  nextActivityMemo,
  planActivityUpdate,
} from '@/resources/user/user-activity';
import { UserActivityService } from '@/resources/user/user-activity.service';
import { UserActivityInterceptor } from '@/resources/user/user-activity.interceptor';

const NOW = Date.parse('2026-12-03T10:00:00.000Z');
const AUTH_TIME = Math.floor(Date.parse('2026-12-03T09:00:00.000Z') / 1000);

describe('FR-admin-user-directory — activity dates', () => {
  describe('planActivityUpdate', () => {
    it('nominal: first call writes last activity and last login', () => {
      expect(planActivityUpdate(undefined, NOW, AUTH_TIME)).toEqual({
        lastSeenAt: new Date(NOW),
        lastLoginAt: new Date(AUTH_TIME * 1000),
      });
    });

    it('edge: no rewrite of last activity within the hour, nor of the same login', () => {
      const memo = nextActivityMemo(undefined, {
        lastSeenAt: new Date(NOW),
        lastLoginAt: new Date(AUTH_TIME * 1000),
      });
      expect(
        planActivityUpdate(
          memo,
          NOW + LAST_SEEN_WRITE_INTERVAL_MS - 1,
          AUTH_TIME,
        ),
      ).toBeNull();
      expect(
        planActivityUpdate(memo, NOW + LAST_SEEN_WRITE_INTERVAL_MS, AUTH_TIME),
      ).toEqual({ lastSeenAt: new Date(NOW + LAST_SEEN_WRITE_INTERVAL_MS) });
    });

    it('edge: last login only moves forward', () => {
      const memo = { lastSeenWrittenAt: NOW, lastLoginSeconds: AUTH_TIME };
      expect(planActivityUpdate(memo, NOW, AUTH_TIME - 60)).toBeNull();
      expect(planActivityUpdate(memo, NOW, AUTH_TIME + 60)).toEqual({
        lastLoginAt: new Date((AUTH_TIME + 60) * 1000),
      });
    });

    it('edge: missing or invalid auth_time leaves last login alone', () => {
      expect(planActivityUpdate(undefined, NOW)).toEqual({
        lastSeenAt: new Date(NOW),
      });
      expect(planActivityUpdate(undefined, NOW, Number.NaN)).toEqual({
        lastSeenAt: new Date(NOW),
      });
    });
  });

  describe('UserActivityService', () => {
    function exec<T>(value: T) {
      return { exec: jest.fn().mockResolvedValue(value) };
    }

    it('nominal: writes conditional updates, then skips the next call', async () => {
      const userModel = {
        updateOne: jest.fn().mockReturnValue(exec({ matchedCount: 1 })),
        exists: jest.fn(),
      };
      const service = new UserActivityService(userModel as never);

      await service.track('kc-1', AUTH_TIME, NOW);
      expect(userModel.updateOne).toHaveBeenCalledTimes(2);
      expect(userModel.updateOne).toHaveBeenCalledWith(
        expect.objectContaining({ keycloakId: 'kc-1' }),
        { $set: { lastLoginAt: new Date(AUTH_TIME * 1000) } },
      );

      await service.track('kc-1', AUTH_TIME, NOW + 1000);
      expect(userModel.updateOne).toHaveBeenCalledTimes(2);
    });

    it('race: account created after the first call is still updated on the next one', async () => {
      const userModel = {
        updateOne: jest.fn().mockReturnValue(exec({ matchedCount: 0 })),
        exists: jest.fn().mockReturnValue(exec(null)),
      };
      const service = new UserActivityService(userModel as never);

      await service.track('kc-1', AUTH_TIME, NOW);
      userModel.updateOne.mockReturnValue(exec({ matchedCount: 1 }));
      await service.track('kc-1', AUTH_TIME, NOW + 1000);
      expect(userModel.updateOne).toHaveBeenCalledTimes(4);
    });

    it('failure: a Mongo error is swallowed and retried on the next call', async () => {
      const userModel = {
        updateOne: jest.fn().mockReturnValue({
          exec: jest.fn().mockRejectedValue(new Error('mongo down')),
        }),
        exists: jest.fn(),
      };
      const service = new UserActivityService(userModel as never);

      await expect(
        service.track('kc-1', AUTH_TIME, NOW),
      ).resolves.toBeUndefined();
      await service.track('kc-1', AUTH_TIME, NOW + 1000);
      expect(userModel.updateOne).toHaveBeenCalledTimes(4);
    });
  });

  describe('UserActivityInterceptor', () => {
    function context(user: unknown) {
      return {
        getType: () => 'http',
        switchToHttp: () => ({ getRequest: () => ({ user }) }),
      } as never;
    }

    it('nominal: tracks an authenticated user after the handler', async () => {
      const activity = { track: jest.fn().mockResolvedValue(undefined) };
      const interceptor = new UserActivityInterceptor(activity as never);
      const result = await lastValueFrom(
        interceptor.intercept(
          context({
            keycloakId: 'kc-1',
            username: 'alice',
            authTime: AUTH_TIME,
          }),
          { handle: () => of('ok') },
        ),
      );
      expect(result).toBe('ok');
      expect(activity.track).toHaveBeenCalledWith('kc-1', AUTH_TIME);
    });

    it('guard: ignores anonymous calls and service accounts', async () => {
      const activity = { track: jest.fn() };
      const interceptor = new UserActivityInterceptor(activity as never);
      await lastValueFrom(
        interceptor.intercept(context(undefined), { handle: () => of('ok') }),
      );
      await lastValueFrom(
        interceptor.intercept(
          context({ keycloakId: 'kc-2', username: 'service-account-payment' }),
          { handle: () => of('ok') },
        ),
      );
      expect(activity.track).not.toHaveBeenCalled();
    });
  });
});
