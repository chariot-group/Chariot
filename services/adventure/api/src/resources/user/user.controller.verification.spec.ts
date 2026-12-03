jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { UserController } from '@/resources/user/user.controller';
import { UserService } from '@/resources/user/user.service';
import { NewsletterService } from '@/resources/user/newsletter.service';
import { SessionAccessService } from '@/common/session/session-access.service';
import { ALLOW_UNVERIFIED_EMAIL_KEY } from '@/common/decorators/allow-unverified-email.decorator';

// @see FR-user-email-verification: only the account gate endpoints stay open while unverified
describe('UserController - e-mail verification', () => {
  let controller: UserController;
  let userService: { sendVerificationEmail: jest.Mock };
  const reflector = new Reflector();
  const keycloakId = '11111111-1111-4111-8111-111111111111';

  const isOpenWhileUnverified = (handler: keyof UserController) =>
    reflector.get<boolean>(
      ALLOW_UNVERIFIED_EMAIL_KEY,
      UserController.prototype[handler] as () => unknown,
    ) === true;

  beforeEach(async () => {
    userService = {
      sendVerificationEmail: jest.fn().mockResolvedValue({
        message: 'sent',
        data: { alreadyVerified: false, retryAfterSeconds: 60 },
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        { provide: UserService, useValue: userService },
        { provide: NewsletterService, useValue: {} },
        { provide: SessionAccessService, useValue: {} },
      ],
    }).compile();
    controller = module.get<UserController>(UserController);
  });

  it('nominal: POST me/verification-email sends for the authenticated user only', async () => {
    const result = await controller.sendVerificationEmail({
      user: { keycloakId },
      headers: { 'accept-language': 'fr' },
    });

    // The site language travels as the mail language fallback (FR-user-email-verification)
    expect(userService.sendVerificationEmail).toHaveBeenCalledWith(
      keycloakId,
      'fr',
    );
    expect(result.data.retryAfterSeconds).toBe(60);
  });

  it('edge: the gate endpoints (read/update own profile, send the mail) are open while unverified', () => {
    expect(isOpenWhileUnverified('findOne')).toBe(true);
    expect(isOpenWhileUnverified('updateProfile')).toBe(true);
    expect(isOpenWhileUnverified('sendVerificationEmail')).toBe(true);
  });

  it('failure: every other user endpoint stays locked while unverified', () => {
    expect(isOpenWhileUnverified('findById')).toBe(false);
    expect(isOpenWhileUnverified('changePassword')).toBe(false);
    expect(isOpenWhileUnverified('addHistory')).toBe(false);
  });

  it('failure: a service error (cooldown, send failure) propagates unchanged', async () => {
    const cooldown = new Error('cooldown');
    userService.sendVerificationEmail.mockRejectedValue(cooldown);

    await expect(
      controller.sendVerificationEmail({ user: { keycloakId } }),
    ).rejects.toBe(cooldown);
  });
});
