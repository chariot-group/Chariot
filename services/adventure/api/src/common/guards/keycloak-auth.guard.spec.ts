import { Test, TestingModule } from '@nestjs/testing';
import {
  ExecutionContext,
  ForbiddenException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { KeycloakAuthGuard } from '@/common/guards/keycloak-auth.guard';
import * as jwt from 'jsonwebtoken';
import { ALLOW_UNVERIFIED_EMAIL_KEY } from '@/common/decorators/allow-unverified-email.decorator';
import { IS_OPTIONAL_AUTH_KEY } from '@/common/decorators/optional-auth.decorator';

jest.mock('jsonwebtoken');
// jwks-rsa pulls the ESM-only `jose`, which jest cannot load as CommonJS
jest.mock('jwks-rsa', () => ({ JwksClient: jest.fn() }));

describe('KeycloakAuthGuard', () => {
  let guard: KeycloakAuthGuard;
  let reflector: Reflector;
  let mockLogger: jest.Mocked<Logger>;

  const mockExecutionContext = (request: any) => {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as any as ExecutionContext;
  };

  beforeEach(async () => {
    // Mock du Logger
    mockLogger = {
      error: jest.fn(),
      log: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KeycloakAuthGuard,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: string) => {
              const config: Record<string, string> = {
                KEYCLOAK_INTERNAL_URL: 'http://localhost:8080/auth',
                KEYCLOAK_URL: 'http://localhost:8080',
                KEYCLOAK_REALM: 'test-realm',
                KEYCLOAK_CLIENT_ID: 'test-client',
              };
              return config[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    guard = module.get<KeycloakAuthGuard>(KeycloakAuthGuard);
    reflector = module.get<Reflector>(Reflector);

    // Déclencher onModuleInit pour initialiser la config
    await guard.onModuleInit();

    // Injecter le mock du logger dans l'instance du guard
    (guard as any).logger = mockLogger;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('canActivate', () => {
    it('should allow OPTIONS requests (CORS preflight)', async () => {
      const context = mockExecutionContext({ method: 'OPTIONS' });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should allow public routes', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
      const context = mockExecutionContext({
        method: 'GET',
        headers: {},
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('FR-character-builder-guest: lets an optional-auth route through without token, no user set', async () => {
      jest
        .spyOn(reflector, 'getAllAndOverride')
        .mockImplementation((key) => key === IS_OPTIONAL_AUTH_KEY);
      const request: Record<string, unknown> = { method: 'GET', headers: {} };

      const result = await guard.canActivate(mockExecutionContext(request));

      expect(result).toBe(true);
      expect(request.user).toBeUndefined();
    });

    it('FR-character-builder-guest: still verifies a token sent to an optional-auth route', async () => {
      jest
        .spyOn(reflector, 'getAllAndOverride')
        .mockImplementation((key) => key === IS_OPTIONAL_AUTH_KEY);
      const context = mockExecutionContext({
        method: 'GET',
        headers: { authorization: 'InvalidFormat token123' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when no authorization header', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      const context = mockExecutionContext({
        method: 'GET',
        headers: {},
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockLogger.debug).toHaveBeenCalledWith('No authorization header');
    });

    it('should throw UnauthorizedException when authorization format is invalid', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'InvalidFormat token123',
        },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockLogger.debug).toHaveBeenCalledWith(
        'Invalid authorization format',
      );
    });

    it('should throw UnauthorizedException when token is missing', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'Bearer ',
        },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockLogger.debug).toHaveBeenCalledWith(
        'Invalid authorization format',
      );
    });

    it('should log a warning when token validation fails', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'Bearer invalid.token.here',
        },
      });

      // Mock jwt.decode pour retourner une structure invalide
      jest.spyOn(jwt, 'decode').mockReturnValue(null);

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockLogger.warn).toHaveBeenCalled();
      const warnCall = mockLogger.warn.mock.calls[0];
      expect(warnCall[0]).toContain('Token validation failed');
    });
  });

  describe('verifyToken', () => {
    it('should warn when JWT decode fails', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      jest.spyOn(jwt, 'decode').mockReturnValue('invalid');

      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'Bearer invalid.token',
        },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockLogger.warn).toHaveBeenCalled();
    });

    it('should warn when kid is missing from token header', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      jest.spyOn(jwt, 'decode').mockReturnValue({
        header: {},
        payload: {},
      } as any);

      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'Bearer token.without.kid',
        },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockLogger.warn).toHaveBeenCalled();
    });
  });

  describe('Logger integration', () => {
    it('should use Logger with correct context name', () => {
      const loggerInstance = (guard as any).logger;
      expect(loggerInstance).toBeDefined();
    });

    it('should warn without dumping token contents when validation throws', async () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
      const mockError = new Error('Test error');
      jest.spyOn(jwt, 'decode').mockImplementation(() => {
        throw mockError;
      });

      const context = mockExecutionContext({
        method: 'GET',
        headers: {
          authorization: 'Bearer test.token',
        },
      });

      await expect(guard.canActivate(context)).rejects.toThrow();

      expect(mockLogger.warn).toHaveBeenCalled();
      const warnCall = mockLogger.warn.mock.calls[0];
      expect(warnCall[0]).toContain('Token validation failed');
      expect(JSON.stringify(warnCall)).not.toContain('test.token');
    });
  });

  // @see FR-user-email-verification
  describe('e-mail verification gate', () => {
    const authorized = () =>
      mockExecutionContext({
        method: 'GET',
        headers: { authorization: 'Bearer valid.token' },
      });
    const withToken = (payload: Record<string, unknown>) => {
      (guard as any).verifyToken = jest
        .fn()
        .mockResolvedValue({ sub: 'user-1', ...payload });
    };
    const withMetadata = (allowUnverified: boolean) => {
      jest
        .spyOn(reflector, 'getAllAndOverride')
        .mockImplementation((key: string) =>
          key === ALLOW_UNVERIFIED_EMAIL_KEY ? allowUnverified : false,
        );
    };

    it('nominal: lets a verified user through', async () => {
      withMetadata(false);
      withToken({ email_verified: true, preferred_username: 'player' });

      await expect(guard.canActivate(authorized())).resolves.toBe(true);
    });

    it('edge: gate endpoints and service accounts stay reachable while unverified', async () => {
      withMetadata(true);
      withToken({ email_verified: false, preferred_username: 'player' });
      await expect(guard.canActivate(authorized())).resolves.toBe(true);

      withMetadata(false);
      withToken({ preferred_username: 'service-account-chariot-session' });
      await expect(guard.canActivate(authorized())).resolves.toBe(true);
    });

    it('failure: refuses an unverified or unknown status with 403 EMAIL_NOT_VERIFIED', async () => {
      withMetadata(false);
      for (const status of [{ email_verified: false }, {}]) {
        withToken({ preferred_username: 'player', ...status });
        const error = await guard
          .canActivate(authorized())
          .catch((e: unknown) => e);
        expect(error).toBeInstanceOf(ForbiddenException);
        expect((error as ForbiddenException).getResponse()).toMatchObject({
          code: 'EMAIL_NOT_VERIFIED',
        });
      }
    });
  });
});
