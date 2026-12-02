const adminClient = {
  auth: jest.fn(),
  users: { sendVerifyEmail: jest.fn(), findOne: jest.fn(), update: jest.fn() },
};
jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => adminClient),
}));

import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { KeycloakService } from '@/resources/user/keycloak.service';

const keycloakId = '11111111-1111-4111-8111-111111111111';

const makeService = (config: Record<string, string | undefined>) =>
  new KeycloakService({
    get: (key: string, fallback?: string) => config[key] ?? fallback,
  } as unknown as ConfigService);

beforeEach(() => {
  jest.clearAllMocks();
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
      redirectUri: 'https://app.chariot.tools/es',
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
