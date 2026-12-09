import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IResponse } from '@/common/dtos/reponse.dto';
import { UserInfoDto } from '@/resources/user/dto/sub/user-info.dto';
import { KeycloakService } from '@/resources/user/keycloak.service';
import {
  NEWSLETTER_ATTRIBUTE,
  NewsletterChangeRequest,
  nextNewsletterConsent,
  parseUnsubscribeFeedback,
} from '@/resources/user/newsletter-consent';
import {
  NewsletterFeedback,
  NewsletterFeedbackDocument,
} from '@/resources/user/schemas/newsletter-feedback.schema';
import { User, UserDocument } from '@/resources/user/schemas/user.schema';
import { UserService } from '@/resources/user/user.service';

/**
 * Newsletter subscription from the profile switch and opt-out feedback history
 * (FR-profile-gdpr: Newsletter consent).
 */
@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(NewsletterFeedback.name)
    private readonly feedbackModel: Model<NewsletterFeedbackDocument>,
    private readonly keycloakService: KeycloakService,
    private readonly userService: UserService,
  ) {}

  /**
   * Applies the requested state: Keycloak attribute first (if it fails nothing is saved), then
   * the Mongo consent, then — for an actual opt-out — one feedback entry.
   */
  async updateSubscription(
    keycloakId: string,
    request: NewsletterChangeRequest,
  ): Promise<IResponse<UserInfoDto>> {
    const parsed = parseUnsubscribeFeedback(request);
    if ('error' in parsed) {
      throw new BadRequestException(parsed.error);
    }

    // Creates the Mongo user on a first connection and checks the Keycloak account exists
    await this.userService.findOne(keycloakId);
    const user = await this.userModel.findOne({ keycloakId }).exec();
    const changed = (user.newsletterOptIn === true) !== request.optIn;

    if (changed) {
      await this.keycloakService.updateUserAttributes(keycloakId, {
        [NEWSLETTER_ATTRIBUTE]: [String(request.optIn)],
      });
      const consent = nextNewsletterConsent(user, request.optIn);
      user.newsletterOptIn = consent.newsletterOptIn;
      user.newsletterConsentAt = consent.newsletterConsentAt;
      await user.save();

      if (!request.optIn) {
        await this.feedbackModel.create({
          keycloakId,
          reasons: parsed.feedback.reasons,
          comment: parsed.feedback.comment,
        });
      }
      this.logger.log(
        `User #${keycloakId} ${request.optIn ? 'subscribed to' : 'unsubscribed from'} the newsletter`,
      );
    }

    return this.userService.findOne(keycloakId);
  }

  /** Opt-out feedback of the user, newest first, without internal identifiers. */
  async findFeedback(
    keycloakId: string,
  ): Promise<
    IResponse<
      Array<Pick<NewsletterFeedback, 'reasons' | 'comment' | 'createdAt'>>
    >
  > {
    const entries = await this.feedbackModel
      .find({ keycloakId })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return {
      message: `${entries.length} newsletter feedback entries for user #${keycloakId}`,
      data: entries.map(({ reasons, comment, createdAt }) => ({
        reasons,
        comment: comment ?? null,
        createdAt,
      })),
    };
  }
}
