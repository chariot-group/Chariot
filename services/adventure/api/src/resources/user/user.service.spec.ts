jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  TOKEN_PURCHASE_CAMPAIGN_NAME,
  UserService,
  VERIFICATION_EMAIL_COOLDOWN_SECONDS,
} from '@/resources/user/user.service';
import { User } from '@/resources/user/schemas/user.schema';
import { KeycloakService } from '@/resources/user/keycloak.service';

describe('UserService - addTokens', () => {
  let service: UserService;
  let userModel: {
    findOne: jest.Mock;
  };

  const keycloakId = '11111111-1111-4111-8111-111111111111';

  beforeEach(async () => {
    userModel = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: {} },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('nominal: credits balance and appends a negative purchase history entry', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const user = {
      balance: 4,
      history: [],
      save,
    };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });

    await service.addTokens(keycloakId, 10);

    expect(user.balance).toBe(14);
    expect(user.history).toHaveLength(1);
    expect(user.history[0]).toMatchObject({
      campaignName: TOKEN_PURCHASE_CAMPAIGN_NAME,
      value: -10,
    });
    expect(user.history[0].date).toBeInstanceOf(Date);
    expect(save).toHaveBeenCalled();
  });

  it('error: throws when user is not found', async () => {
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.addTokens(keycloakId, 5)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});

describe('UserService - updateUser preferredLocale', () => {
  let service: UserService;
  let userModel: {
    findOne: jest.Mock;
    create: jest.Mock;
  };
  let keycloakService: {
    updateUser: jest.Mock;
    getUserById: jest.Mock;
    updateUserAttributes: jest.Mock;
  };

  const keycloakId = '11111111-1111-4111-8111-111111111111';

  beforeEach(async () => {
    userModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      updateUserAttributes: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        firstName: 'John',
        lastName: 'Doe',
        attributes: {},
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('nominal: persists preferredLocale on the user record', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const user = {
      keycloakId,
      balance: 1,
      history: [],
      preferredLocale: 'fr',
      save,
    };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });

    const response = await service.updateUser(keycloakId, {
      firstName: 'John',
      preferredLocale: 'es',
    });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      firstName: 'John',
    });
    expect(user.preferredLocale).toBe('es');
    expect(save).toHaveBeenCalled();
    expect(response.data.preferredLocale).toBe('es');
  });

  it('nominal: persists the field help preference without touching Keycloak names (FR-character-field-help)', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const user = { keycloakId, balance: 1, history: [], save };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });

    const response = await service.updateUser(keycloakId, {
      showFieldHelp: false,
    });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {});
    expect(save).toHaveBeenCalled();
    expect(response.data.showFieldHelp).toBe(false);
  });

  it('nominal: normalizes name case before calling Keycloak (FR-user-profile-keycloak)', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        keycloakId,
        balance: 1,
        history: [],
        save,
      }),
    });

    await service.updateUser(keycloakId, {
      firstName: '  JEAN-pierre  ',
      lastName: "o'NEIL",
    });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      firstName: 'Jean-Pierre',
      lastName: "O'Neil",
    });
  });

  it('nominal: returns the refreshed account status after a correction', async () => {
    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ keycloakId, balance: 1, history: [] }),
    });

    const response = await service.updateUser(keycloakId, {
      lastName: 'Doe',
    });

    expect(response.data.accountStatus.invalidFields).toEqual([]);
  });

  it('edge: leaves preferredLocale unchanged when omitted', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const user = {
      keycloakId,
      balance: 1,
      history: [],
      preferredLocale: 'fr',
      save,
    };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });

    const response = await service.updateUser(keycloakId, {
      firstName: 'Jane',
    });

    expect(save).not.toHaveBeenCalled();
    expect(response.data.preferredLocale).toBe('fr');
  });

  // @see FR-user-email-verification: E-mail language (Keycloak kept in sync)
  it('nominal: a language change is also written on Keycloak for its own mails', async () => {
    const user = { keycloakId, balance: 1, history: [], save: jest.fn() };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });

    await service.updateUser(keycloakId, { preferredLocale: 'es' });

    expect(keycloakService.updateUserAttributes).toHaveBeenCalledWith(
      keycloakId,
      { locale: ['es'] },
    );
  });

  it('failure: a Keycloak locale error never fails the language change', async () => {
    const user = { keycloakId, balance: 1, history: [], save: jest.fn() };
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(user),
    });
    keycloakService.updateUserAttributes.mockRejectedValue(new Error('down'));

    const response = await service.updateUser(keycloakId, {
      preferredLocale: 'en',
    });

    expect(user.save).toHaveBeenCalled();
    expect(response.data.preferredLocale).toBe('en');
  });
});

// @see FR-user-public-profile-read-access: User Profile Read Access by ID
describe('UserService - findPublicProfile', () => {
  let service: UserService;
  let userModel: Record<string, jest.Mock>;
  let keycloakService: {
    getUserById: jest.Mock;
  };

  const targetId = '22222222-2222-4222-8222-222222222222';

  beforeEach(async () => {
    userModel = {};
    keycloakService = {
      getUserById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('nominal: returns only public display fields, never email/balance/history', async () => {
    keycloakService.getUserById.mockResolvedValue({
      id: targetId,
      email: 'victim@example.com',
      username: 'victim',
      firstName: 'Victim',
      lastName: 'User',
      attributes: { avatar: ['https://example.com/avatar.png'] },
    });

    const response = await service.findPublicProfile(targetId);

    expect(response.data).toEqual({
      keycloakId: targetId,
      username: 'victim',
      firstName: 'Victim',
      lastName: 'User',
      avatar: 'https://example.com/avatar.png',
    });
    expect(response.data).not.toHaveProperty('email');
    expect(response.data).not.toHaveProperty('balance');
    expect(response.data).not.toHaveProperty('history');
    // No DB lookup needed for a public profile — only Keycloak fields are exposed
    expect(userModel.findOne).toBeUndefined();
  });

  it('edge: missing avatar attribute resolves to null, not an error', async () => {
    keycloakService.getUserById.mockResolvedValue({
      id: targetId,
      email: 'victim@example.com',
      username: 'victim',
      firstName: 'Victim',
      lastName: 'User',
      attributes: {},
    });

    const response = await service.findPublicProfile(targetId);

    expect(response.data.avatar).toBeNull();
  });

  it('failure: throws NotFoundException when the user does not exist in Keycloak', async () => {
    keycloakService.getUserById.mockResolvedValue(null);

    await expect(service.findPublicProfile(targetId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('failure: wraps unexpected errors as InternalServerErrorException', async () => {
    keycloakService.getUserById.mockRejectedValue(new Error('Keycloak down'));

    await expect(service.findPublicProfile(targetId)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});

describe('UserService - findOne first-connection name sync (FR-user-profile-keycloak)', () => {
  let service: UserService;
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  let keycloakService: { updateUser: jest.Mock; getUserById: jest.Mock };
  const keycloakId = '11111111-1111-4111-8111-111111111111';

  const setup = async (names: { firstName: string; lastName: string }) => {
    userModel = { findOne: jest.fn(), create: jest.fn() };
    keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        attributes: {},
        ...names,
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  };

  const firstConnection = () => {
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    userModel.create.mockResolvedValue({ keycloakId, balance: 1, history: [] });
  };

  it('nominal: normalizes valid names on the first connection and returns them', async () => {
    await setup({ firstName: 'JEAN-pierre', lastName: 'dupont' });
    firstConnection();

    const response = await service.findOne(keycloakId);

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      firstName: 'Jean-Pierre',
      lastName: 'Dupont',
    });
    expect(response.data.firstName).toBe('Jean-Pierre');
    expect(response.data.lastName).toBe('Dupont');
    expect(response.data.accountStatus.invalidFields).toEqual([]);
  });

  it('edge: exposes the invalid fields in the account status', async () => {
    await setup({ firstName: 'Jean', lastName: '1' });
    firstConnection();

    const response = await service.findOne(keycloakId);

    expect(response.data.accountStatus.invalidFields).toEqual(['lastName']);
  });

  it('edge: does nothing on later connections or when names are already normalized', async () => {
    await setup({ firstName: 'JEAN', lastName: 'DUPONT' });
    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ keycloakId, balance: 1, history: [] }),
    });
    await service.findOne(keycloakId);
    expect(keycloakService.updateUser).not.toHaveBeenCalled();

    await setup({ firstName: 'Jean', lastName: 'Dupont' });
    firstConnection();
    await service.findOne(keycloakId);
    expect(keycloakService.updateUser).not.toHaveBeenCalled();
  });

  it('edge: never touches invalid names, and only normalizes the valid one', async () => {
    await setup({ firstName: 'JEAN', lastName: '1' });
    firstConnection();

    await service.findOne(keycloakId);

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      firstName: 'Jean',
    });
  });

  it('failure: a Keycloak error does not block the connection', async () => {
    await setup({ firstName: 'JEAN', lastName: 'DUPONT' });
    firstConnection();
    keycloakService.updateUser.mockRejectedValue(new Error('Keycloak down'));

    const response = await service.findOne(keycloakId);

    expect(response.data.firstName).toBe('JEAN');
  });
});

// @see FR-user-email-verification
describe('UserService - e-mail verification', () => {
  let service: UserService;
  let userModel: {
    findOne: jest.Mock;
    create: jest.Mock;
    findOneAndUpdate: jest.Mock;
    updateOne: jest.Mock;
  };
  let keycloakService: {
    updateUser: jest.Mock;
    getUserById: jest.Mock;
    sendVerifyEmail: jest.Mock;
    updateUserAttributes: jest.Mock;
  };
  const keycloakId = '11111111-1111-4111-8111-111111111111';
  const exec = (value: unknown) => ({
    exec: jest.fn().mockResolvedValue(value),
  });

  const setup = async (keycloakUser: Record<string, unknown>) => {
    userModel = {
      findOne: jest
        .fn()
        .mockReturnValue(
          exec({ keycloakId, balance: 1, history: [], preferredLocale: 'es' }),
        ),
      create: jest.fn(),
      findOneAndUpdate: jest.fn().mockReturnValue(exec({ keycloakId })),
      updateOne: jest.fn().mockReturnValue(exec({})),
    };
    keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        firstName: 'Jean',
        lastName: 'Dupont',
        emailVerified: false,
        attributes: {},
        ...keycloakUser,
      }),
      sendVerifyEmail: jest.fn().mockResolvedValue(undefined),
      updateUserAttributes: jest.fn().mockResolvedValue(undefined),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  };

  it('nominal: sends the link in the user locale and starts the cooldown', async () => {
    await setup({});

    const response = await service.sendVerificationEmail(keycloakId);

    expect(keycloakService.sendVerifyEmail).toHaveBeenCalledWith(
      keycloakId,
      'es',
    );
    expect(userModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ keycloakId }),
      { $set: { verificationEmailSentAt: expect.any(Date) } },
    );
    expect(response.data).toEqual({
      alreadyVerified: false,
      retryAfterSeconds: VERIFICATION_EMAIL_COOLDOWN_SECONDS,
    });
  });

  it('edge: an already verified address sends nothing', async () => {
    await setup({ emailVerified: true });

    const response = await service.sendVerificationEmail(keycloakId);

    expect(keycloakService.sendVerifyEmail).not.toHaveBeenCalled();
    expect(response.data.alreadyVerified).toBe(true);
  });

  it('edge (race): a send inside the cooldown is refused with 429 and the remaining delay', async () => {
    await setup({});
    userModel.findOneAndUpdate.mockReturnValue(exec(null));
    userModel.findOne.mockReturnValue(
      exec({
        keycloakId,
        verificationEmailSentAt: new Date(Date.now() - 20_000),
      }),
    );

    const error = await service
      .sendVerificationEmail(keycloakId)
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: 'VERIFICATION_EMAIL_COOLDOWN',
      retryAfterSeconds: 40,
    });
    expect(keycloakService.sendVerifyEmail).not.toHaveBeenCalled();
  });

  it('failure: a Keycloak send error returns 503 and releases the cooldown', async () => {
    await setup({});
    keycloakService.sendVerifyEmail.mockRejectedValue(new Error('SMTP down'));

    const error = await service
      .sendVerificationEmail(keycloakId)
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect(userModel.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ keycloakId }),
      { $unset: { verificationEmailSentAt: 1 } },
    );
  });

  it('nominal: a first connection with an unverified address sends the link', async () => {
    await setup({});
    userModel.findOne.mockReturnValueOnce(exec(null));
    userModel.create.mockResolvedValue({ keycloakId, balance: 1, history: [] });

    const response = await service.findOne(keycloakId);

    expect(keycloakService.sendVerifyEmail).toHaveBeenCalled();
    expect(response.data.accountStatus.emailVerified).toBe(false);
  });

  it('edge: changing the e-mail resets the status and sends a new link', async () => {
    // Verified before the update, unverified once Keycloak applied it
    await setup({});
    keycloakService.getUserById.mockResolvedValueOnce({
      id: keycloakId,
      email: 'user@example.com',
      firstName: 'Jean',
      lastName: 'Dupont',
      emailVerified: true,
    });

    await service.updateUser(keycloakId, { email: 'new@example.com' });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      email: 'new@example.com',
      emailVerified: false,
    });
    expect(keycloakService.sendVerifyEmail).toHaveBeenCalled();
  });

  it('edge: correcting an irregular account resets its e-mail status', async () => {
    await setup({ lastName: '1', emailVerified: true });

    await service.updateUser(keycloakId, { lastName: 'Dupont' });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      lastName: 'Dupont',
      emailVerified: false,
    });
    expect(keycloakService.sendVerifyEmail).not.toHaveBeenCalled();
  });

  it('edge: an unchanged e-mail or a regular name edit keeps the status', async () => {
    await setup({ emailVerified: true });

    await service.updateUser(keycloakId, {
      email: 'USER@example.com',
      firstName: 'Paul',
    });

    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      email: 'USER@example.com',
      firstName: 'Paul',
    });
  });

  // @see FR-user-email-verification: E-mail language
  const withMongoUser = (fields: Record<string, unknown>) =>
    userModel.findOne.mockReturnValue(
      exec({ keycloakId, balance: 1, history: [], ...fields }),
    );

  it('nominal (language): writes the account language on Keycloak before sending', async () => {
    await setup({ attributes: { locale: ['en'], avatar: ['a.png'] } });

    await service.sendVerificationEmail(keycloakId, 'fr-FR,fr;q=0.9');

    expect(keycloakService.updateUserAttributes).toHaveBeenCalledWith(
      keycloakId,
      { locale: ['es'] },
    );
    expect(
      keycloakService.updateUserAttributes.mock.invocationCallOrder[0],
    ).toBeLessThan(keycloakService.sendVerifyEmail.mock.invocationCallOrder[0]);
    expect(keycloakService.sendVerifyEmail).toHaveBeenCalledWith(
      keycloakId,
      'es',
    );
  });

  it('edge (language): no account language → registration language, else the site language', async () => {
    await setup({ attributes: { locale: ['fr'] } });
    withMongoUser({});

    await service.sendVerificationEmail(keycloakId, 'en');
    expect(keycloakService.updateUserAttributes).not.toHaveBeenCalled();
    expect(keycloakService.sendVerifyEmail).toHaveBeenCalledWith(
      keycloakId,
      'fr',
    );

    await setup({ attributes: {} });
    withMongoUser({});
    await service.sendVerificationEmail(keycloakId, 'es');
    expect(keycloakService.updateUserAttributes).toHaveBeenCalledWith(
      keycloakId,
      { locale: ['es'] },
    );
  });

  it('failure (language): a Keycloak attribute error still sends the e-mail', async () => {
    await setup({});
    keycloakService.updateUserAttributes.mockRejectedValue(new Error('down'));

    await expect(
      service.sendVerificationEmail(keycloakId),
    ).resolves.toMatchObject({ data: { alreadyVerified: false } });
    expect(keycloakService.sendVerifyEmail).toHaveBeenCalledWith(
      keycloakId,
      'es',
    );
  });
});

describe('UserService - newsletter consent (FR-profile-gdpr)', () => {
  let service: UserService;
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  let keycloakService: {
    updateUser: jest.Mock;
    getUserById: jest.Mock;
    updateUserAttributes: jest.Mock;
  };
  const keycloakId = '11111111-1111-4111-8111-111111111111';

  const setup = async (attributes: Record<string, string[]>) => {
    userModel = { findOne: jest.fn(), create: jest.fn() };
    keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      updateUserAttributes: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        firstName: 'Jean',
        lastName: 'Dupont',
        emailVerified: true,
        attributes,
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  };

  const firstConnection = () => {
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    userModel.create.mockImplementation(async (doc) => doc);
  };

  it('nominal: a first connection records the ticked registration box, dated', async () => {
    await setup({ newsletterOptIn: ['true'] });
    firstConnection();

    const response = await service.findOne(keycloakId);

    expect(userModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        newsletterOptIn: true,
        newsletterConsentAt: expect.any(Date),
      }),
    );
    expect(response.data.newsletterOptIn).toBe(true);
    expect(response.data.newsletterConsentAt).toBeInstanceOf(Date);
  });

  it('edge: an untouched box records false without date; an existing user without fields reads false', async () => {
    await setup({});
    firstConnection();
    const created = await service.findOne(keycloakId);
    expect(created.data.newsletterOptIn).toBe(false);
    expect(created.data.newsletterConsentAt).toBeNull();

    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ keycloakId, balance: 1, history: [] }),
    });
    const existing = await service.findOne(keycloakId);
    expect(existing.data.newsletterOptIn).toBe(false);
    expect(existing.data.newsletterConsentAt).toBeNull();
  });

  it('nominal: a first connection with the field help box unchecked records the help off (FR-character-field-help)', async () => {
    await setup({ showFieldHelp: ['false'] });
    firstConnection();

    const response = await service.findOne(keycloakId);

    expect(userModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ showFieldHelp: false }),
    );
    expect(response.data.showFieldHelp).toBe(false);
  });

  it('edge: without the attribute the help is on; an existing user without the field reads on', async () => {
    await setup({});
    firstConnection();
    const created = await service.findOne(keycloakId);
    expect(created.data.showFieldHelp).toBe(true);

    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ keycloakId, balance: 1, history: [] }),
    });
    const existing = await service.findOne(keycloakId);
    expect(existing.data.showFieldHelp).toBe(true);
  });
});

describe('UserService - first connection after validation (FR-user-email-verification: Link landing)', () => {
  let service: UserService;
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  const keycloakId = '11111111-1111-4111-8111-111111111111';

  const setup = async (emailVerified: boolean) => {
    userModel = { findOne: jest.fn(), create: jest.fn() };
    const keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      sendVerifyEmail: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        firstName: 'Jean',
        lastName: 'Dupont',
        emailVerified,
        attributes: {},
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
  };

  it('nominal: the first connection of a validated account is flagged once', async () => {
    await setup(true);
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    userModel.create.mockImplementation(async (doc) => doc);

    const response = await service.findOne(keycloakId);

    expect(response.data.accountStatus.justValidated).toBe(true);
  });

  it('edge: later connections are not flagged', async () => {
    await setup(true);
    userModel.findOne.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ keycloakId, balance: 1, history: [] }),
    });

    const response = await service.findOne(keycloakId);

    expect(response.data.accountStatus.justValidated).toBeUndefined();
  });

  it('failure: an unvalidated first connection is never flagged', async () => {
    await setup(false);
    userModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    userModel.create.mockImplementation(async (doc) => doc);

    const response = await service.findOne(keycloakId);

    expect(response.data.accountStatus.justValidated).toBeUndefined();
  });
});

describe('UserService - findOne concurrent first connection (FR-user-email-verification)', () => {
  let service: UserService;
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  let keycloakService: { updateUser: jest.Mock; getUserById: jest.Mock };
  let sendVerification: jest.SpyInstance;
  const keycloakId = '22222222-2222-4222-8222-222222222222';
  const stored = { keycloakId, balance: 1, history: [] };

  beforeEach(async () => {
    userModel = { findOne: jest.fn(), create: jest.fn() };
    keycloakService = {
      updateUser: jest.fn().mockResolvedValue(undefined),
      getUserById: jest.fn().mockResolvedValue({
        id: keycloakId,
        email: 'user@example.com',
        username: 'player',
        firstName: 'JEAN',
        lastName: 'Dupont',
        emailVerified: false,
        attributes: {},
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: KeycloakService, useValue: keycloakService },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
    sendVerification = jest
      .spyOn(service, 'sendVerificationEmail')
      .mockResolvedValue({
        message: 'sent',
        data: { alreadyVerified: false, retryAfterSeconds: 60 },
      });
  });

  const findOneResults = (...results: unknown[]) => {
    for (const result of results) {
      userModel.findOne.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue(result),
      });
    }
  };

  it('nominal: the request that creates the account runs the first-connection effects', async () => {
    findOneResults(null, stored);
    userModel.create.mockResolvedValue(stored);

    const response = await service.findOne(keycloakId);

    expect(userModel.create).toHaveBeenCalledTimes(1);
    expect(keycloakService.updateUser).toHaveBeenCalledWith(keycloakId, {
      firstName: 'Jean',
    });
    expect(sendVerification).toHaveBeenCalledTimes(1);
    expect(response.data.balance).toBe(1);
  });

  it('race: a duplicate key reuses the account created by the concurrent request, without a second e-mail', async () => {
    findOneResults(null, stored);
    userModel.create.mockRejectedValue({
      code: 11000,
      message: 'E11000 duplicate key',
    });

    const response = await service.findOne(keycloakId);

    expect(response.data.keycloakId).toBe(keycloakId);
    expect(response.data.balance).toBe(1);
    expect(sendVerification).not.toHaveBeenCalled();
    expect(keycloakService.updateUser).not.toHaveBeenCalled();
  });

  it('failure: any other creation error still answers 500', async () => {
    findOneResults(null);
    userModel.create.mockRejectedValue(new Error('Mongo down'));

    await expect(service.findOne(keycloakId)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(userModel.findOne).toHaveBeenCalledTimes(1);
  });

  it('failure: a duplicate key with no account to reuse answers 500', async () => {
    findOneResults(null, null);
    userModel.create.mockRejectedValue({
      code: 11000,
      message: 'E11000 duplicate key',
    });

    await expect(service.findOne(keycloakId)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
