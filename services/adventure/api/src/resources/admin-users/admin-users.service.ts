import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';
import { KeycloakService } from '@/resources/user/keycloak.service';
import { User, UserDocument } from '@/resources/user/schemas/user.schema';
import {
  NewsletterFeedback,
  NewsletterFeedbackDocument,
} from '@/resources/user/schemas/newsletter-feedback.schema';
import {
  DirectoryAccount,
  DirectoryQuery,
  DirectoryRow,
  filterDirectory,
  mergeDirectory,
  paginate,
  sortDirectory,
  toNewsletterCsv,
} from '@/resources/admin-users/admin-users.utils';

/** Keycloak listings are reused this long (FR-admin-user-directory: Data contract). */
export const KEYCLOAK_DIRECTORY_CACHE_MS = 60_000;

const ACCOUNT_FIELDS =
  'keycloakId preferredLocale newsletterOptIn newsletterConsentAt lastLoginAt lastSeenAt';

export interface DirectoryPage {
  data: DirectoryRow[];
  pagination: { page: number; offset: number; totalItems: number };
}

export interface AdminUserDetail extends DirectoryRow {
  preferredMeasurementUnit: string | null;
  showBothUnits: boolean;
  balance: number | null;
  history: { date: string; campaignName: string; value: number }[];
  newsletterFeedback: {
    date: string | null;
    reasons: string[];
    comment: string | null;
  }[];
}

/**
 * Read-only user directory for the admin client: Keycloak identity merged with the Chariot account.
 * @see FR-admin-user-directory
 */
@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);
  private cache: { users: UserRepresentation[]; expiresAt: number } | null =
    null;
  private inFlight: Promise<UserRepresentation[]> | null = null;

  constructor(
    private readonly keycloakService: KeycloakService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(NewsletterFeedback.name)
    private readonly feedbackModel: Model<NewsletterFeedbackDocument>,
  ) {}

  async list(query: DirectoryQuery): Promise<DirectoryPage> {
    const rows = await this.loadDirectory();
    const filtered = filterDirectory(rows, query);
    const sorted = sortDirectory(filtered, query.sort, query.order);
    return {
      data: paginate(sorted, query.page, query.limit),
      pagination: {
        page: query.page,
        offset: query.limit,
        totalItems: filtered.length,
      },
    };
  }

  async newsletterCsv(): Promise<string> {
    return toNewsletterCsv(await this.loadDirectory());
  }

  async detail(keycloakId: string): Promise<AdminUserDetail> {
    let kcUser: UserRepresentation;
    try {
      kcUser = await this.keycloakService.getUserById(keycloakId);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw this.keycloakUnavailable(error);
    }

    const [account, feedback] = await Promise.all([
      this.userModel.findOne({ keycloakId }).lean().exec(),
      this.feedbackModel
        .find({ keycloakId })
        .sort({ createdAt: -1 })
        .lean()
        .exec(),
    ]);

    const [row] = mergeDirectory(
      [kcUser],
      account ? [account as DirectoryAccount] : [],
    );
    if (!row) throw new NotFoundException(`User not found: ${keycloakId}`);

    return {
      ...row,
      preferredMeasurementUnit: account?.preferredMeasurementUnit ?? null,
      showBothUnits: account?.showBothUnits === true,
      balance: account ? account.balance : null,
      history: [...(account?.history ?? [])]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map((h) => ({
          date: new Date(h.date).toISOString(),
          campaignName: h.campaignName,
          value: h.value,
        })),
      newsletterFeedback: feedback.map((f) => ({
        date: f.createdAt ? new Date(f.createdAt).toISOString() : null,
        reasons: f.reasons ?? [],
        comment: f.comment ?? null,
      })),
    };
  }

  private async loadDirectory(): Promise<DirectoryRow[]> {
    const [keycloakUsers, accounts] = await Promise.all([
      this.keycloakUsers(),
      this.userModel.find({}, ACCOUNT_FIELDS).lean().exec(),
    ]);
    return mergeDirectory(keycloakUsers, accounts as DirectoryAccount[]);
  }

  private async keycloakUsers(): Promise<UserRepresentation[]> {
    if (this.cache && Date.now() < this.cache.expiresAt)
      return this.cache.users;
    this.inFlight ??= this.keycloakService
      .listAllUsers()
      .then((users) => {
        this.cache = {
          users,
          expiresAt: Date.now() + KEYCLOAK_DIRECTORY_CACHE_MS,
        };
        return users;
      })
      .catch((error) => {
        throw this.keycloakUnavailable(error);
      })
      .finally(() => {
        this.inFlight = null;
      });
    return this.inFlight;
  }

  private keycloakUnavailable(error: unknown): BadGatewayException {
    this.logger.error(
      `Keycloak unavailable for the admin user directory: ${(error as Error)?.message}`,
    );
    return new BadGatewayException('Keycloak unavailable');
  }
}
