jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { KeycloakService } from '@/resources/user/keycloak.service';
import { NewsletterService } from '@/resources/user/newsletter.service';
import { NewsletterFeedback } from '@/resources/user/schemas/newsletter-feedback.schema';
import { User } from '@/resources/user/schemas/user.schema';
import { UserService } from '@/resources/user/user.service';

// @see FR-profile-gdpr: Newsletter consent (profile switch and opt-out feedback)
describe('NewsletterService', () => {
  const keycloakId = '11111111-1111-4111-8111-111111111111';
  const earlier = new Date('2026-11-01T12:00:00Z');
  let service: NewsletterService;
  let user: Record<string, unknown> & { save: jest.Mock };
  let userModel: { findOne: jest.Mock };
  let feedbackModel: { create: jest.Mock; find: jest.Mock };
  let keycloakService: { updateUserAttributes: jest.Mock };
  let userService: { findOne: jest.Mock };

  beforeEach(async () => {
    user = {
      keycloakId,
      newsletterOptIn: true,
      newsletterConsentAt: earlier,
      save: jest.fn().mockResolvedValue(undefined),
    };
    userModel = {
      findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(user) })),
    };
    feedbackModel = {
      create: jest.fn().mockResolvedValue({}),
      find: jest.fn(),
    };
    keycloakService = {
      updateUserAttributes: jest.fn().mockResolvedValue(undefined),
    };
    userService = {
      findOne: jest.fn(async () => ({
        message: 'ok',
        data: { newsletterOptIn: user.newsletterOptIn },
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NewsletterService,
        { provide: getModelToken(User.name), useValue: userModel },
        {
          provide: getModelToken(NewsletterFeedback.name),
          useValue: feedbackModel,
        },
        { provide: KeycloakService, useValue: keycloakService },
        { provide: UserService, useValue: userService },
      ],
    }).compile();
    service = module.get(NewsletterService);
  });

  it('nominal: opting out writes Keycloak first, dates the consent and stores the feedback', async () => {
    const response = await service.updateSubscription(keycloakId, {
      optIn: false,
      reasons: ['too-many-emails', 'other'],
      comment: '  Pas le temps  ',
    });

    expect(keycloakService.updateUserAttributes).toHaveBeenCalledWith(
      keycloakId,
      { newsletterOptIn: ['false'] },
    );
    expect(
      keycloakService.updateUserAttributes.mock.invocationCallOrder[0],
    ).toBeLessThan(user.save.mock.invocationCallOrder[0]);
    expect(user.newsletterOptIn).toBe(false);
    expect(user.newsletterConsentAt).not.toEqual(earlier);
    expect(feedbackModel.create).toHaveBeenCalledWith({
      keycloakId,
      reasons: ['too-many-emails', 'other'],
      comment: 'Pas le temps',
    });
    expect(response.data.newsletterOptIn).toBe(false);
  });

  it('nominal: opting in saves the consent without any feedback entry', async () => {
    user.newsletterOptIn = false;
    user.newsletterConsentAt = null;

    await service.updateSubscription(keycloakId, { optIn: true });

    expect(keycloakService.updateUserAttributes).toHaveBeenCalledWith(
      keycloakId,
      { newsletterOptIn: ['true'] },
    );
    expect(user.newsletterOptIn).toBe(true);
    expect(user.newsletterConsentAt).toBeInstanceOf(Date);
    expect(feedbackModel.create).not.toHaveBeenCalled();
  });

  it('failure: an opt-out without any reason is refused before any write', async () => {
    await expect(
      service.updateSubscription(keycloakId, { optIn: false }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(keycloakService.updateUserAttributes).not.toHaveBeenCalled();
    expect(user.save).not.toHaveBeenCalled();
    expect(feedbackModel.create).not.toHaveBeenCalled();
  });

  it('edge: an unchanged value writes nothing and keeps the date', async () => {
    await service.updateSubscription(keycloakId, { optIn: true });

    expect(keycloakService.updateUserAttributes).not.toHaveBeenCalled();
    expect(user.save).not.toHaveBeenCalled();
    expect(user.newsletterConsentAt).toBe(earlier);
  });

  it('failure: « other » without comment is refused before any write', async () => {
    await expect(
      service.updateSubscription(keycloakId, {
        optIn: false,
        reasons: ['other'],
        comment: '   ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(keycloakService.updateUserAttributes).not.toHaveBeenCalled();
    expect(user.save).not.toHaveBeenCalled();
    expect(feedbackModel.create).not.toHaveBeenCalled();
  });

  it('failure: a Keycloak error saves nothing in Mongo', async () => {
    keycloakService.updateUserAttributes.mockRejectedValue(
      new Error('keycloak down'),
    );

    await expect(
      service.updateSubscription(keycloakId, {
        optIn: false,
        reasons: ['not-relevant'],
      }),
    ).rejects.toThrow('keycloak down');
    expect(user.save).not.toHaveBeenCalled();
    expect(user.newsletterOptIn).toBe(true);
    expect(feedbackModel.create).not.toHaveBeenCalled();
  });

  it('returns the feedback history newest first, without internal identifiers', async () => {
    const createdAt = new Date('2026-12-01T09:00:00Z');
    const sort = jest.fn().mockReturnValue({
      lean: () => ({
        exec: jest.fn().mockResolvedValue([
          {
            _id: 'x',
            keycloakId,
            reasons: ['not-relevant'],
            comment: null,
            createdAt,
          },
        ]),
      }),
    });
    feedbackModel.find.mockReturnValue({ sort });

    const response = await service.findFeedback(keycloakId);

    expect(feedbackModel.find).toHaveBeenCalledWith({ keycloakId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(response.data).toEqual([
      { reasons: ['not-relevant'], comment: null, createdAt },
    ]);
  });
});
