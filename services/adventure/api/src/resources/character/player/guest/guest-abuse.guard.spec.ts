import {
  ExecutionContext,
  ForbiddenException,
  HttpException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  clientIp,
  GUEST_RATE_LIMITS,
  GuestAbuseAction,
  GuestAbuseGuard,
  GuestRateLimiter,
  TURNSTILE_VERIFY_URL,
  verifyTurnstile,
} from '@/resources/character/player/guest/guest-abuse.guard';

/** FR-character-builder-guest — Anti-abuse */
const contextFor = (
  headers: Record<string, string> = {},
  ip = '203.0.113.7',
): ExecutionContext =>
  ({
    getHandler: () => () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ ip, headers }) }),
  }) as unknown as ExecutionContext;

const guardFor = (action: GuestAbuseAction | undefined) =>
  new GuestAbuseGuard({
    get: () => action,
  } as unknown as Reflector);

describe('GuestAbuseGuard', () => {
  const originalSecret = process.env.TURNSTILE_SECRET_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env.TURNSTILE_SECRET_KEY = originalSecret;
    global.fetch = originalFetch;
  });

  it('nominal: a creation with a valid Turnstile token passes', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    const fetchMock = jest
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      guardFor('create').canActivate(
        contextFor({ 'x-turnstile-token': 'token' }),
      ),
    ).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      TURNSTILE_VERIFY_URL,
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('failure: a creation without or with an invalid token is refused (403)', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    }) as unknown as typeof fetch;
    const guard = guardFor('create');

    await expect(guard.canActivate(contextFor())).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      guard.canActivate(contextFor({ 'x-turnstile-token': 'bad' })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('edge: without a secret key the check is skipped; updates never need a token', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    await expect(guardFor('create').canActivate(contextFor())).resolves.toBe(
      true,
    );
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    await expect(guardFor('update').canActivate(contextFor())).resolves.toBe(
      true,
    );
    await expect(guardFor(undefined).canActivate(contextFor())).resolves.toBe(
      true,
    );
  });

  it('failure: beyond the hourly limit the IP gets 429', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const guard = guardFor('create');
    for (let i = 0; i < GUEST_RATE_LIMITS.create; i += 1) {
      await guard.canActivate(contextFor());
    }
    await expect(guard.canActivate(contextFor())).rejects.toMatchObject({
      status: 429,
    });
    await expect(
      guard.canActivate(contextFor({}, '198.51.100.1')),
    ).resolves.toBe(true);
    await expect(guard.canActivate(contextFor())).rejects.toBeInstanceOf(
      HttpException,
    );
  });
});

describe('GuestRateLimiter', () => {
  it('edge: the window slides after one hour', () => {
    let now = 0;
    const limiter = new GuestRateLimiter(() => now);
    for (let i = 0; i < GUEST_RATE_LIMITS.update; i += 1) {
      expect(limiter.take('update', 'ip')).toBe(true);
    }
    expect(limiter.take('update', 'ip')).toBe(false);
    expect(limiter.take('create', 'ip')).toBe(true);
    now = 60 * 60 * 1000 + 1;
    expect(limiter.take('update', 'ip')).toBe(true);
  });
});

describe('clientIp and verifyTurnstile', () => {
  it('prefers Cloudflare, then the last forwarded hop, then the socket', () => {
    expect(
      clientIp({ headers: { 'cf-connecting-ip': '1.1.1.1' }, ip: '9.9.9.9' }),
    ).toBe('1.1.1.1');
    expect(
      clientIp({
        headers: { 'x-forwarded-for': 'spoofed, 2.2.2.2' },
        ip: '9.9.9.9',
      }),
    ).toBe('2.2.2.2');
    expect(clientIp({ headers: {}, ip: '9.9.9.9' })).toBe('9.9.9.9');
  });

  it('failure: a network error or a non-OK answer fails the check', async () => {
    await expect(
      verifyTurnstile('s', 't', 'ip', () => Promise.reject(new Error('down'))),
    ).resolves.toBe(false);
    await expect(
      verifyTurnstile('s', 't', 'ip', async () => ({
        ok: false,
        json: async () => ({ success: true }),
      })),
    ).resolves.toBe(false);
  });
});
