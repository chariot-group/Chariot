const adminClient: {
  auth: jest.Mock;
  accessToken?: string;
  refreshToken?: string;
  users: Record<string, jest.Mock>;
} = {
  auth: jest.fn(),
  users: { sendVerifyEmail: jest.fn(), findOne: jest.fn(), update: jest.fn() },
};
jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => adminClient),
}));

import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { KeycloakService, jwtExpiry } from '@/resources/user/keycloak.service';

const keycloakId = '11111111-1111-4111-8111-111111111111';

const makeService = (config: Record<string, string | undefined>) =>
  new KeycloakService({
    get: (key: string, fallback?: string) => config[key] ?? fallback,
  } as unknown as ConfigService);

beforeEach(() => {
  jest.clearAllMocks();
  delete adminClient.accessToken;
  delete adminClient.refreshToken;
  adminClient.auth.mockResolvedValue(undefined);
  adminClient.users.sendVerifyEmail.mockResolvedValue(undefined);
  adminClient.users.update.mockResolvedValue(undefined);
});

// @see FR-user-email-verification
describe('KeycloakService - sendVerifyEmail', () => {
  it('nominal: the link brings the user back to the app in their locale, for the app client', async () => {
    const service = makeService({
      KEYCLOAK_REALM: 'chariot',
      KEYCLOAK_CLIENT_ID: 'chariot-app',
      FRONTEND_URL: 'https://app.chariot.tools/',
    });

    await service.sendVerifyEmail(keycloakId, 'es');

    expect(adminClient.users.sendVerifyEmail).toHaveBeenCalledWith({
      realm: 'chariot',
      id: keycloakId,
      clientId: 'chariot-app',
      redirectUri: 'https://app.chariot.tools/es/welcome',
    });
  });

  it('edge: without FRONTEND_URL no redirect is set (Keycloak keeps its own landing)', async () => {
    const service = makeService({ KEYCLOAK_CLIENT_ID: 'chariot-app' });

    await service.sendVerifyEmail(keycloakId);

    expect(adminClient.users.sendVerifyEmail).toHaveBeenCalledWith(
      expect.objectContaining({ redirectUri: undefined }),
    );
  });

  it('failure: a Keycloak send error propagates', async () => {
    adminClient.users.sendVerifyEmail.mockRejectedValue(new Error('smtp'));
    const service = makeService({});

    await expect(service.sendVerifyEmail(keycloakId)).rejects.toThrow('smtp');
  });
});

// @see FR-profile-gdpr: Keycloak kept in sync
describe('KeycloakService - updateUserAttributes', () => {
  it('nominal: merges the new attribute and sends the identity back (names, e-mail and avatar kept)', async () => {
    adminClient.users.findOne.mockResolvedValue({
      id: keycloakId,
      username: 'player',
      email: 'player@example.com',
      firstName: 'Jean',
      lastName: 'Dupont',
      attributes: { avatar: ['a.png'], newsletterOptIn: ['true'] },
    });
    const service = makeService({ KEYCLOAK_REALM: 'chariot' });

    await service.updateUserAttributes(keycloakId, {
      newsletterOptIn: ['false'],
    });

    expect(adminClient.users.update).toHaveBeenCalledWith(
      { realm: 'chariot', id: keycloakId },
      expect.objectContaining({
        username: 'player',
        email: 'player@example.com',
        firstName: 'Jean',
        lastName: 'Dupont',
        attributes: { avatar: ['a.png'], newsletterOptIn: ['false'] },
      }),
    );
  });

  it('edge: a user without attributes gets only the new one', async () => {
    adminClient.users.findOne.mockResolvedValue({ id: keycloakId });
    const service = makeService({});

    await service.updateUserAttributes(keycloakId, {
      newsletterOptIn: ['true'],
    });

    expect(adminClient.users.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ attributes: { newsletterOptIn: ['true'] } }),
    );
  });

  it('failure: an unknown user is refused without any write', async () => {
    adminClient.users.findOne.mockResolvedValue(null);
    const service = makeService({});

    await expect(
      service.updateUserAttributes(keycloakId, { newsletterOptIn: ['true'] }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(adminClient.users.update).not.toHaveBeenCalled();
  });
});

/** Unsigned JWT expiring in `seconds` (only `exp` is read). */
const jwt = (seconds: number) =>
  `h.${Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }),
  ).toString('base64url')}.s`;

const issueTokens = (accessSeconds: number, refreshSeconds: number) => {
  adminClient.auth.mockImplementation(async () => {
    adminClient.accessToken = jwt(accessSeconds);
    adminClient.refreshToken = jwt(refreshSeconds);
  });
};

// Admin token reuse: one Keycloak session instead of a login per call
describe('KeycloakService - admin token reuse', () => {
  const config = {
    KEYCLOAK_REALM: 'chariot',
    KEYCLOAK_CLIENT_ID: 'chariot-app',
  };

  it('nominal: a valid token is reused across calls (a single password login)', async () => {
    issueTokens(300, 1800);
    const service = makeService(config);

    await service.sendVerifyEmail(keycloakId, 'fr');
    await service.sendVerifyEmail(keycloakId, 'fr');
    await service.sendVerifyEmail(keycloakId, 'fr');

    expect(adminClient.auth).toHaveBeenCalledTimes(1);
    expect(adminClient.auth).toHaveBeenCalledWith(
      expect.objectContaining({ grantType: 'password' }),
    );
  });

  it('edge (race): concurrent calls share one login', async () => {
    issueTokens(300, 1800);
    const service = makeService(config);

    await Promise.all([
      service.sendVerifyEmail(keycloakId, 'fr'),
      service.sendVerifyEmail(keycloakId, 'en'),
      service.sendVerifyEmail(keycloakId, 'es'),
    ]);

    expect(adminClient.auth).toHaveBeenCalledTimes(1);
  });

  it('edge: an access token about to expire is renewed on the same session (refresh token)', async () => {
    issueTokens(20, 1800); // inside the 30 s margin: renewed on next call
    const service = makeService(config);

    await service.sendVerifyEmail(keycloakId, 'fr');
    await service.sendVerifyEmail(keycloakId, 'fr');

    expect(adminClient.auth).toHaveBeenCalledTimes(2);
    expect(adminClient.auth).toHaveBeenLastCalledWith(
      expect.objectContaining({
        grantType: 'refresh_token',
        clientId: 'admin-cli',
      }),
    );
  });

  it('failure: a refused refresh falls back to a password login; a failed login is retried next call', async () => {
    issueTokens(20, 1800);
    const service = makeService(config);
    await service.sendVerifyEmail(keycloakId, 'fr');

    adminClient.auth
      .mockRejectedValueOnce(new Error('refresh refused'))
      .mockImplementationOnce(async () => {
        adminClient.accessToken = jwt(300);
        adminClient.refreshToken = jwt(1800);
      });
    await service.sendVerifyEmail(keycloakId, 'fr');
    expect(adminClient.auth).toHaveBeenLastCalledWith(
      expect.objectContaining({ grantType: 'password' }),
    );

    delete adminClient.accessToken;
    adminClient.auth
      .mockRejectedValueOnce(new Error('refresh refused'))
      .mockRejectedValueOnce(new Error('keycloak down'));
    await expect(service.sendVerifyEmail(keycloakId, 'fr')).rejects.toThrow(
      'keycloak down',
    );
    // Nothing cached after a failure: the next call logs in again and succeeds
    const callsBefore = adminClient.auth.mock.calls.length;
    await service.sendVerifyEmail(keycloakId, 'fr');
    expect(adminClient.auth.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('jwtExpiry: unreadable tokens never count as valid', () => {
    expect(jwtExpiry(undefined)).toBe(0);
    expect(jwtExpiry('not-a-jwt')).toBe(0);
    expect(jwtExpiry(jwt(60))).toBeGreaterThan(Date.now());
  });
});
