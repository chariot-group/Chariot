import type { SupportedLocale } from '@/common/constants/locale.constant';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  isValidPersonName,
  normalizePersonName,
} from '@/common/person-name/person-name';
import { UserInfoDto } from '@/resources/user/dto/sub/user-info.dto';
import { computeAccountStatus } from '@/resources/user/dto/sub/account-status.dto';
import { PublicUserInfoDto } from '@/resources/user/dto/sub/public-user-info.dto';
import { KeycloakService } from '@/resources/user/keycloak.service';
import { IResponse } from '@/common/dtos/reponse.dto';
import { User, UserDocument } from '@/resources/user/schemas/user.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';
import { AddHistoryDto } from '@/resources/user/dto/add-history.dto';
import {
  initialNewsletterConsent,
  readRegistrationNewsletterChoice,
} from '@/resources/user/newsletter-consent';
import {
  readRegistrationFieldHelpChoice,
  resolveShowFieldHelp,
} from '@/resources/user/field-help-preference';
import {
  KEYCLOAK_LOCALE_ATTRIBUTE,
  resolveEmailLocale,
} from '@/resources/user/email-locale';

export const TOKEN_PURCHASE_CAMPAIGN_NAME = 'Shop';

/** Minimum delay between two verification e-mails for one account (FR-user-email-verification). */
export const VERIFICATION_EMAIL_COOLDOWN_SECONDS = 60;

/** MongoDB error code of a unique index violation. */
const MONGO_DUPLICATE_KEY = 11000;

export interface VerificationEmailResult {
  /** The address was already verified: nothing was sent. */
  alreadyVerified: boolean;
  /** Seconds before the next send is allowed. */
  retryAfterSeconds: number;
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);
  private readonly SERVICE_NAME: string = UserService.name;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly keycloakService: KeycloakService,
  ) {}

  /**
   * Registration goes through the Keycloak form, which cannot transform values:
   * normalize the case of valid names on the user's first connection.
   * Invalid names are left untouched (they need the user's correction) and a
   * Keycloak failure never blocks the connection.
   * @see FR-user-profile-keycloak: Person name rules
   */
  private async syncNameCaseOnFirstConnection(
    keycloakId: string,
    keycloakUser: UserRepresentation,
  ): Promise<void> {
    const changes: { firstName?: string; lastName?: string } = {};
    for (const field of ['firstName', 'lastName'] as const) {
      const current = keycloakUser[field];
      if (typeof current !== 'string' || !isValidPersonName(current)) continue;
      const normalized = normalizePersonName(current);
      if (normalized !== current) changes[field] = normalized;
    }
    if (Object.keys(changes).length === 0) return;

    try {
      await this.keycloakService.updateUser(keycloakId, changes);
      Object.assign(keycloakUser, changes);
    } catch (error) {
      this.logger.warn(
        `Could not normalize names of user #${keycloakId} on first connection: ${error.message}`,
        this.SERVICE_NAME,
      );
    }
  }

  /**
   * Sends the verification e-mail, at most once per cooldown window. The window is claimed
   * atomically in Mongo before sending (two concurrent requests cannot both send), and released
   * if Keycloak fails, so a failed send never consumes the cooldown.
   * @see FR-user-email-verification
   */
  async sendVerificationEmail(
    keycloakId: string,
    siteLocale?: string | string[],
  ): Promise<IResponse<VerificationEmailResult>> {
    const keycloakUser = await this.keycloakService.getUserById(keycloakId);
    if (!keycloakUser) {
      throw new NotFoundException(`User #${keycloakId} not found in Keycloak`);
    }
    if (keycloakUser.emailVerified === true) {
      return {
        message: 'E-mail address already verified',
        data: { alreadyVerified: true, retryAfterSeconds: 0 },
      };
    }

    const user =
      (await this.userModel.findOne({ keycloakId }).exec()) ??
      (await this.userModel.create({ keycloakId, balance: 1, history: [] }));

    const now = new Date();
    const windowStart = new Date(
      now.getTime() - VERIFICATION_EMAIL_COOLDOWN_SECONDS * 1000,
    );
    const claimed = await this.userModel
      .findOneAndUpdate(
        {
          keycloakId,
          $or: [
            { verificationEmailSentAt: { $exists: false } },
            { verificationEmailSentAt: null },
            { verificationEmailSentAt: { $lte: windowStart } },
          ],
        },
        { $set: { verificationEmailSentAt: now } },
      )
      .exec();

    if (!claimed) {
      const latest = await this.userModel.findOne({ keycloakId }).exec();
      const sentAt = (latest ?? user).verificationEmailSentAt ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(
          (sentAt.getTime() +
            VERIFICATION_EMAIL_COOLDOWN_SECONDS * 1000 -
            now.getTime()) /
            1000,
        ),
      );
      throw new HttpException(
        {
          message: 'A verification e-mail was sent recently, please wait',
          code: 'VERIFICATION_EMAIL_COOLDOWN',
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Keycloak writes the mail in the account's `locale` attribute (FR-user-email-verification)
    const locale = resolveEmailLocale({
      accountLocale: user.preferredLocale,
      registrationLocale: keycloakUser.attributes?.[KEYCLOAK_LOCALE_ATTRIBUTE],
      siteLocale,
    });
    await this.syncKeycloakLocale(keycloakId, keycloakUser, locale);

    try {
      await this.keycloakService.sendVerifyEmail(
        keycloakId,
        locale ?? undefined,
      );
    } catch (error) {
      // Release the window: a failed send is not a send
      await this.userModel
        .updateOne(
          { keycloakId, verificationEmailSentAt: now },
          claimed.verificationEmailSentAt
            ? {
                $set: {
                  verificationEmailSentAt: claimed.verificationEmailSentAt,
                },
              }
            : { $unset: { verificationEmailSentAt: 1 } },
        )
        .exec();
      this.logger.error(
        `Verification e-mail could not be sent to user #${keycloakId}: ${error.message}`,
        error.stack,
        this.SERVICE_NAME,
      );
      throw new ServiceUnavailableException({
        message: 'The verification e-mail could not be sent, please retry',
        code: 'VERIFICATION_EMAIL_FAILED',
      });
    }

    this.logger.log(
      `Verification e-mail sent to user #${keycloakId}`,
      this.SERVICE_NAME,
    );
    return {
      message: 'Verification e-mail sent',
      data: {
        alreadyVerified: false,
        retryAfterSeconds: VERIFICATION_EMAIL_COOLDOWN_SECONDS,
      },
    };
  }

  /**
   * Writes the mail language on the Keycloak account (other attributes kept) when it differs.
   * Best effort: a failure is logged and never blocks the send or the profile change; the next
   * send writes it again (FR-user-email-verification: E-mail language).
   */
  private async syncKeycloakLocale(
    keycloakId: string,
    keycloakUser: Pick<UserRepresentation, 'attributes'> | null,
    locale: SupportedLocale | null,
  ): Promise<void> {
    if (
      !locale ||
      keycloakUser?.attributes?.[KEYCLOAK_LOCALE_ATTRIBUTE]?.[0] === locale
    ) {
      return;
    }
    try {
      await this.keycloakService.updateUserAttributes(keycloakId, {
        [KEYCLOAK_LOCALE_ATTRIBUTE]: [locale],
      });
    } catch (error) {
      this.logger.warn(
        `Could not set the e-mail language of user #${keycloakId}: ${error.message}`,
        this.SERVICE_NAME,
      );
    }
  }

  /** Best effort: a send failure is logged and never blocks the caller (the user can resend). */
  private async trySendVerificationEmail(
    keycloakId: string,
    siteLocale?: string | string[],
  ): Promise<void> {
    try {
      await this.sendVerificationEmail(keycloakId, siteLocale);
    } catch (error) {
      this.logger.warn(
        `Automatic verification e-mail skipped for user #${keycloakId}: ${error.message}`,
        this.SERVICE_NAME,
      );
    }
  }

  /**
   * Creates the Chariot account of a first connection. The client sends several `GET /user/me` at once after
   * sign-in: when another request created the account in between, the unique `keycloakId` index refuses this
   * one (duplicate key) and the account it created is returned instead (`created: false`), so the first-connection
   * side effects (name normalization, verification e-mail) run only once. @see FR-user-email-verification
   */
  private async createOnFirstConnection(
    id: string,
    keycloakUser: UserRepresentation,
  ): Promise<{
    user: Awaited<ReturnType<typeof this.userModel.create>>;
    created: boolean;
  }> {
    try {
      const user = await this.userModel.create({
        keycloakId: id,
        balance: 1,
        history: [],
        // Registration choice carried by the Keycloak attribute (FR-profile-gdpr)
        ...initialNewsletterConsent(
          readRegistrationNewsletterChoice(keycloakUser),
        ),
        // Registration choice, on unless explicitly unchecked (FR-character-field-help)
        showFieldHelp: readRegistrationFieldHelpChoice(keycloakUser),
      });
      return { user, created: true };
    } catch (error) {
      if ((error as { code?: number })?.code !== MONGO_DUPLICATE_KEY)
        throw error;
      const existing = await this.userModel.findOne({ keycloakId: id }).exec();
      if (!existing) throw error;
      this.logger.debug(
        `User #${id} created by a concurrent request, reusing it`,
        this.SERVICE_NAME,
      );
      return { user: existing, created: false };
    }
  }

  async findOne(
    id: string,
    siteLocale?: string | string[],
  ): Promise<IResponse<UserInfoDto>> {
    try {
      const start: number = Date.now();
      const keycloakUser: UserRepresentation =
        await this.keycloakService.getUserById(id);
      if (!keycloakUser) {
        const message: string = `User #${id} not found in Keycloak`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      let user = await this.userModel.findOne({ keycloakId: id }).exec();
      // First connection of an account already validated: Keycloak finished the registration in
      // this browser without the landing marker, so the client needs this to show the toast.
      let justValidated = false;
      let created = false;
      if (!user) {
        justValidated = keycloakUser.emailVerified === true;
        this.logger.debug(
          `User #${id} not found in database, creating new user`,
          this.SERVICE_NAME,
        );
        const outcome = await this.createOnFirstConnection(id, keycloakUser);
        user = outcome.user;
        created = outcome.created;
      }
      if (created) {
        // First connection: names typed at registration are only normalized client-side
        await this.syncNameCaseOnFirstConnection(id, keycloakUser);
        // New account: the verification e-mail leaves right away (FR-user-email-verification)
        if (keycloakUser.emailVerified !== true) {
          await this.trySendVerificationEmail(id, siteLocale);
          // Pick up the send date so the gate shows the mail as already sent
          user =
            (await this.userModel.findOne({ keycloakId: id }).exec()) ?? user;
        }
      }
      const end: number = Date.now();

      const data: UserInfoDto = {
        keycloakId: keycloakUser.id,
        email: keycloakUser.email,
        username: keycloakUser.username,
        firstName: keycloakUser.firstName,
        lastName: keycloakUser.lastName,
        avatar: keycloakUser.attributes?.avatar?.[0] || null,
        balance: user.balance,
        history: user.history,
        preferredLocale: user.preferredLocale,
        preferredMeasurementUnit: user.preferredMeasurementUnit,
        showBothUnits: user.showBothUnits,
        showFieldHelp: resolveShowFieldHelp(user.showFieldHelp),
        newsletterOptIn: user.newsletterOptIn === true,
        newsletterConsentAt: user.newsletterConsentAt ?? null,
        accountStatus: {
          ...computeAccountStatus(keycloakUser, user),
          ...(justValidated ? { justValidated: true } : {}),
        },
      };

      const message: string = `User #${id} found in ${end - start}ms`;
      this.logger.debug(message, this.SERVICE_NAME);

      return {
        message,
        data,
      };
    } catch (error) {
      // Re-throw HTTP exceptions as-is (they already have the correct status code)
      if (error instanceof HttpException) {
        throw error;
      }

      // Only transform unexpected errors into 500
      const message = `Error while fetching user #${id}: ${error.message}`;
      this.logger.error(message, error.stack, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  /**
   * Get another user's public profile by Keycloak ID.
   * Returns only non-sensitive, display-oriented fields — never email,
   * balance or history, regardless of the requested id (including the
   * caller's own id, which should go through `findOne`/`GET /user/me`
   * instead).
   * @see FR-user-public-profile-read-access: User Profile Read Access by ID
   */
  async findPublicProfile(id: string): Promise<IResponse<PublicUserInfoDto>> {
    try {
      const start: number = Date.now();
      const keycloakUser: UserRepresentation =
        await this.keycloakService.getUserById(id);
      if (!keycloakUser) {
        const message: string = `User #${id} not found in Keycloak`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      const data: PublicUserInfoDto = {
        keycloakId: keycloakUser.id,
        username: keycloakUser.username,
        firstName: keycloakUser.firstName,
        lastName: keycloakUser.lastName,
        avatar: keycloakUser.attributes?.avatar?.[0] || null,
      };

      const end: number = Date.now();
      const message: string = `Public profile for user #${id} found in ${end - start}ms`;
      this.logger.debug(message, this.SERVICE_NAME);

      return {
        message,
        data,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const message = `Error while fetching public profile for user #${id}: ${error.message}`;
      this.logger.error(message, error.stack, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  /**
   * Change password for authenticated user
   * @param keycloakId Keycloak user ID
   * @param currentPassword Current password to verify
   * @param newPassword New password to set
   * @throws UnauthorizedException if current password is incorrect
   * @throws ForbiddenException if new password doesn't meet policy
   * @see FR-user-password-change: User Password Change
   */
  async changePassword(
    keycloakId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    try {
      const start: number = Date.now();

      // Retrieve user to get username
      const keycloakUser: UserRepresentation =
        await this.keycloakService.getUserById(keycloakId);
      if (!keycloakUser) {
        const message: string = `User #${keycloakId} not found in Keycloak`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      // Change password via Keycloak
      await this.keycloakService.changeUserPassword(
        keycloakId,
        keycloakUser.username,
        currentPassword,
        newPassword,
      );

      const end: number = Date.now();
      const message: string = `Password changed successfully for user #${keycloakId} in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);
    } catch (error) {
      const message = `Error while changing password for user #${keycloakId}: ${error.message}`;
      this.logger.error(message, null, this.SERVICE_NAME);
      throw error;
    }
  }

  async updateUser(
    keycloakId: string,
    updateData: {
      firstName?: string;
      lastName?: string;
      email?: string;
      preferredLocale?: string;
      preferredMeasurementUnit?: string;
      showBothUnits?: boolean;
      showFieldHelp?: boolean;
    },
    siteLocale?: string | string[],
  ): Promise<IResponse<UserInfoDto>> {
    try {
      const start: number = Date.now();

      const {
        preferredLocale,
        preferredMeasurementUnit,
        showBothUnits,
        showFieldHelp,
        ...keycloakUpdateData
      } = updateData;

      // Normalize name case server-side before persisting (FR-user-profile-keycloak)
      if (keycloakUpdateData.firstName !== undefined) {
        keycloakUpdateData.firstName = normalizePersonName(
          keycloakUpdateData.firstName,
        );
      }
      if (keycloakUpdateData.lastName !== undefined) {
        keycloakUpdateData.lastName = normalizePersonName(
          keycloakUpdateData.lastName,
        );
      }

      // E-mail verification resets (FR-user-email-verification)
      const correctsNames =
        keycloakUpdateData.firstName !== undefined ||
        keycloakUpdateData.lastName !== undefined;
      const current: UserRepresentation | null =
        keycloakUpdateData.email !== undefined || correctsNames
          ? await this.keycloakService.getUserById(keycloakId)
          : null;
      const emailChanged =
        keycloakUpdateData.email !== undefined &&
        keycloakUpdateData.email.trim().toLowerCase() !==
          (current?.email ?? '').trim().toLowerCase();
      // An irregular account predates the rules, so its address was never verified by us: the
      // e-mail migration cannot reach it (Keycloak refuses any update while names are invalid),
      // so it is reset here, in the same update that fixes the names.
      const fixesIrregularAccount =
        correctsNames &&
        !!current &&
        computeAccountStatus(current).invalidFields.length > 0;
      const keycloakPayload: typeof keycloakUpdateData & {
        emailVerified?: boolean;
      } = { ...keycloakUpdateData };
      if (emailChanged || fixesIrregularAccount) {
        keycloakPayload.emailVerified = false;
      }

      // Update user in Keycloak
      await this.keycloakService.updateUser(keycloakId, keycloakPayload);

      if (emailChanged) {
        // New address: send its verification link at once, regardless of the cooldown
        await this.userModel
          .updateOne({ keycloakId }, { $unset: { verificationEmailSentAt: 1 } })
          .exec();
        await this.trySendVerificationEmail(keycloakId, siteLocale);
      }

      // Fetch updated user data from Keycloak
      const keycloakUser: UserRepresentation =
        await this.keycloakService.getUserById(keycloakId);
      if (!keycloakUser) {
        const message: string = `User #${keycloakId} not found in Keycloak after update`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      // Get user from database (for balance and history)
      let user = await this.userModel.findOne({ keycloakId }).exec();
      if (!user) {
        this.logger.debug(
          `User #${keycloakId} not found in database, creating new user`,
          this.SERVICE_NAME,
        );
        user = await this.userModel.create({
          keycloakId,
          balance: 1,
          history: [],
        });
      }

      if (preferredLocale !== undefined) {
        user.preferredLocale = preferredLocale;
      }
      if (preferredMeasurementUnit !== undefined) {
        user.preferredMeasurementUnit = preferredMeasurementUnit;
      }
      if (showBothUnits !== undefined) {
        user.showBothUnits = showBothUnits;
      }
      if (showFieldHelp !== undefined) {
        user.showFieldHelp = showFieldHelp;
      }
      if (
        preferredLocale !== undefined ||
        preferredMeasurementUnit !== undefined ||
        showBothUnits !== undefined ||
        showFieldHelp !== undefined
      ) {
        await user.save();
      }
      if (preferredLocale !== undefined) {
        // Mails sent by Keycloak itself (forgot password) follow the account language
        await this.syncKeycloakLocale(
          keycloakId,
          keycloakUser,
          resolveEmailLocale({ accountLocale: preferredLocale }),
        );
      }

      const end: number = Date.now();

      const data: UserInfoDto = {
        keycloakId: keycloakUser.id,
        email: keycloakUser.email,
        username: keycloakUser.username,
        firstName: keycloakUser.firstName,
        lastName: keycloakUser.lastName,
        avatar: keycloakUser.attributes?.avatar?.[0] || null,
        balance: user.balance,
        history: user.history,
        preferredLocale: user.preferredLocale,
        preferredMeasurementUnit: user.preferredMeasurementUnit,
        showBothUnits: user.showBothUnits,
        showFieldHelp: resolveShowFieldHelp(user.showFieldHelp),
        newsletterOptIn: user.newsletterOptIn === true,
        newsletterConsentAt: user.newsletterConsentAt ?? null,
        accountStatus: computeAccountStatus(keycloakUser, user),
      };

      const message: string = `User #${keycloakId} updated successfully in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);

      return {
        message,
        data,
      };
    } catch (error) {
      // Re-throw HTTP exceptions as-is (they already have the correct status code)
      if (error instanceof HttpException) {
        throw error;
      }

      // Only transform unexpected errors into 500
      const message = `Error while updating user #${keycloakId}: ${error.message}`;
      this.logger.error(message, error.stack, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  async addHistory(
    keycloakId: string,
    addHistoryDto: AddHistoryDto,
  ): Promise<IResponse<UserInfoDto>> {
    try {
      const start: number = Date.now();

      let user = await this.userModel.findOne({ keycloakId }).exec();
      if (!user) {
        const message: string = `User #${keycloakId} not found in database`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      if (addHistoryDto.value > 0 && user.balance < addHistoryDto.value) {
        const message = `Insufficient token balance for user #${keycloakId}`;
        this.logger.warn(message, this.SERVICE_NAME);
        throw new BadRequestException(message);
      }

      user.history.push({
        date: new Date(),
        campaignName: addHistoryDto.campaignName,
        value: addHistoryDto.value,
      });
      user.balance -= addHistoryDto.value;
      await user.save();

      const keycloakUser: UserRepresentation =
        await this.keycloakService.getUserById(keycloakId);
      if (!keycloakUser) {
        const message: string = `User #${keycloakId} not found in Keycloak`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      const end: number = Date.now();

      const data: UserInfoDto = {
        keycloakId: keycloakUser.id,
        email: keycloakUser.email,
        username: keycloakUser.username,
        firstName: keycloakUser.firstName,
        lastName: keycloakUser.lastName,
        avatar: keycloakUser.attributes?.avatar?.[0] || null,
        balance: user.balance,
        history: user.history,
        preferredLocale: user.preferredLocale,
        preferredMeasurementUnit: user.preferredMeasurementUnit,
        showBothUnits: user.showBothUnits,
        showFieldHelp: resolveShowFieldHelp(user.showFieldHelp),
        newsletterOptIn: user.newsletterOptIn === true,
        newsletterConsentAt: user.newsletterConsentAt ?? null,
        accountStatus: computeAccountStatus(keycloakUser, user),
      };

      const message: string = `History entry added for user #${keycloakId} in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);

      return { message, data };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const message = `Error while adding history for user #${keycloakId}: ${error.message}`;
      this.logger.error(message, error.stack, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  async getBalance(keycloakId: string): Promise<number> {
    const user = await this.userModel.findOne({ keycloakId }).exec();
    if (!user) {
      const message: string = `User #${keycloakId} not found in database`;
      this.logger.error(message, null, this.SERVICE_NAME);
      throw new NotFoundException(message);
    }
    return user.balance;
  }

  async addTokens(keycloakId: string, amount: number): Promise<void> {
    try {
      const start: number = Date.now();

      const user = await this.userModel.findOne({ keycloakId }).exec();
      if (!user) {
        const message: string = `User #${keycloakId} not found in database`;
        this.logger.error(message, null, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      user.balance += amount;
      user.history.push({
        date: new Date(),
        campaignName: TOKEN_PURCHASE_CAMPAIGN_NAME,
        value: -amount,
      });
      await user.save();

      const end: number = Date.now();
      const message: string = `Added ${amount} tokens to user #${keycloakId} in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);
    } catch (error) {
      const message = `Error while adding tokens to user #${keycloakId}: ${error.message}`;
      this.logger.error(message, error.stack, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  async getUserAvatar(keycloakId: string): Promise<string | null> {
    try {
      const user = await this.keycloakService.getUserById(keycloakId);
      return user.attributes?.avatar?.[0] ?? null;
    } catch (error) {
      this.logger.warn(
        `Could not fetch avatar for user ${keycloakId}: ${error.message}`,
        this.SERVICE_NAME,
      );
      return null;
    }
  }

  async updateUserAvatar(keycloakId: string, avatar: string): Promise<void> {
    await this.keycloakService.updateUserAttributes(keycloakId, {
      avatar: avatar ? [avatar] : [],
    });
  }
}
