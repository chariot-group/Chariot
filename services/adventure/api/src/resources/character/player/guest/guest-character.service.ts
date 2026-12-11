import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Error as MongooseError, Model, Types } from 'mongoose';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';
import { Player } from '@/resources/character/player/schemas/player.schema';
import { PlayerService } from '@/resources/character/player/player.service';
import { RulesetReferenceService } from '@/resources/ruleset/reference/ruleset-reference.service';
import { IResponse } from '@/common/dtos/reponse.dto';
import {
  GuestCharacter,
  GuestCharacterDocument,
} from '@/resources/character/player/guest/schemas/guest-character.schema';
import {
  createGuestToken,
  hashGuestToken,
  isGuestTokenFormat,
} from '@/resources/character/player/guest/guest-token';

/** Largest guest sheet accepted (serialized), the express JSON limit of the API. */
export const GUEST_SHEET_MAX_BYTES = 100 * 1024;

/** Owner placeholder used only to validate the sheet with the Player schema; never stored. */
const VALIDATION_OWNER = '00000000-0000-4000-8000-000000000000';

/** Sheet keys that belong to the account or the storage, never to a guest sheet. */
const STRIPPED_SHEET_KEYS = [
  '_id',
  '__v',
  'kind',
  'createdBy',
  'createdAt',
  'updatedAt',
  'deletedAt',
  'groups',
  'rulesetId',
  'builderAnswers',
  'builderLevel',
  'avatar',
];

/** What the guest link shows: the sheet while unsaved, then the character it became, or nothing left. */
export type GuestCharacterView =
  | {
      status: 'unsaved';
      sheet: Record<string, unknown>;
      rulesetId: string | null;
      builderAnswers: Record<string, unknown> | null;
      builderLevel: number | null;
      updatedAt?: Date;
    }
  | { status: 'saved'; characterId: string }
  | { status: 'deleted' };

type StoredGuest = Pick<
  GuestCharacter,
  | 'sheet'
  | 'rulesetId'
  | 'builderAnswers'
  | 'builderLevel'
  | 'characterId'
  | 'savingBy'
> & { updatedAt?: Date };

/**
 * Guest sheets: created and changed through their link without an account, saved once to an account.
 * @see FR-character-builder-guest
 */
@Injectable()
export class GuestCharacterService {
  private readonly logger = new Logger(GuestCharacterService.name);

  constructor(
    @InjectModel(GuestCharacter.name)
    private readonly guestModel: Model<GuestCharacterDocument>,
    @InjectModel(Character.name)
    private readonly characterModel: Model<Character>,
    private readonly rulesetReference: RulesetReferenceService,
    private readonly playerService: PlayerService,
  ) {}

  /** Stores a new guest sheet; the token is returned once, never stored. */
  async create(
    dto: CreatePlayerDto,
  ): Promise<IResponse<GuestCharacterView & { token: string }>> {
    const fields = await this.toStoredFields(dto);
    const token = createGuestToken();
    const created = await this.guestModel.create({
      ...fields,
      tokenHash: hashGuestToken(token),
    });
    this.logger.log(`Guest sheet #${created._id} created`);
    return {
      message: 'Guest sheet created',
      data: { token, ...this.unsavedView(created.toObject()) },
    };
  }

  async findByToken(token: unknown): Promise<IResponse<GuestCharacterView>> {
    const guest = await this.findStored(token);
    if (!guest.characterId) {
      return { message: 'Guest sheet found', data: this.unsavedView(guest) };
    }
    const character = await this.characterModel
      .findById(guest.characterId)
      .select('deletedAt')
      .lean()
      .exec();
    const data: GuestCharacterView =
      character && !character.deletedAt
        ? { status: 'saved', characterId: String(guest.characterId) }
        : { status: 'deleted' };
    return { message: 'Guest sheet found', data };
  }

  /** Replaces the sheet while it is not saved to an account (nor being saved). */
  async update(
    token: unknown,
    dto: CreatePlayerDto,
  ): Promise<IResponse<GuestCharacterView>> {
    const tokenHash = this.hashOrNotFound(token);
    const fields = await this.toStoredFields(dto);
    const updated = await this.guestModel
      .findOneAndUpdate(
        { tokenHash, characterId: null, savingBy: null },
        { $set: fields },
        { new: true },
      )
      .lean()
      .exec();
    if (!updated) {
      await this.findStored(token);
      throw new ConflictException('Guest sheet already saved to an account');
    }
    return {
      message: 'Guest sheet updated',
      data: this.unsavedView(updated as StoredGuest),
    };
  }

  /**
   * Saves the guest sheet to the account: creates the Player from the creation form, then links it. Guarded so a
   * guest sheet becomes one character only; a failed creation releases the guard.
   */
  async saveToAccount(
    token: unknown,
    dto: CreatePlayerDto,
    userId: string,
  ): Promise<IResponse<Player>> {
    const tokenHash = this.hashOrNotFound(token);
    const guest = await this.guestModel
      .findOneAndUpdate(
        { tokenHash, characterId: null, savingBy: null },
        { $set: { savingBy: userId } },
        { new: true },
      )
      .lean()
      .exec();
    if (!guest) {
      await this.findStored(token);
      throw new ConflictException('Guest sheet already saved to an account');
    }

    try {
      const created = await this.playerService.create(
        {
          ...dto,
          groups: [],
          rulesetId:
            dto.rulesetId ??
            (guest.rulesetId ? String(guest.rulesetId) : undefined),
          builderAnswers:
            dto.builderAnswers ?? guest.builderAnswers ?? undefined,
          builderLevel: dto.builderLevel ?? guest.builderLevel ?? undefined,
        } as CreatePlayerDto,
        userId,
      );
      await this.guestModel
        .updateOne(
          { tokenHash, savingBy: userId },
          { $set: { characterId: created.data._id, savedAt: new Date() } },
        )
        .exec();
      this.logger.log(
        `Guest sheet #${guest._id} saved as Player #${created.data._id}`,
      );
      return {
        message: 'Guest sheet saved to the account',
        data: created.data,
      };
    } catch (error) {
      await this.guestModel
        .updateOne(
          { tokenHash, savingBy: userId, characterId: null },
          { $set: { savingBy: null } },
        )
        .exec();
      throw error;
    }
  }

  private hashOrNotFound(token: unknown): string {
    // Same answer as an unknown token: no hint whether a token exists.
    if (!isGuestTokenFormat(token))
      throw new NotFoundException('Guest sheet not found');
    return hashGuestToken(token);
  }

  private async findStored(token: unknown): Promise<StoredGuest> {
    const guest = await this.guestModel
      .findOne({ tokenHash: this.hashOrNotFound(token) })
      .lean()
      .exec();
    if (!guest) throw new NotFoundException('Guest sheet not found');
    return guest as StoredGuest;
  }

  private unsavedView(guest: StoredGuest): GuestCharacterView {
    return {
      status: 'unsaved',
      sheet: guest.sheet,
      rulesetId: guest.rulesetId ? String(guest.rulesetId) : null,
      builderAnswers: guest.builderAnswers ?? null,
      builderLevel: guest.builderLevel ?? null,
      updatedAt: guest.updatedAt,
    };
  }

  /**
   * Validates the sheet like a Player creation (same schema, defaults applied) and keeps only the sheet itself:
   * no owner, no group, no photo.
   */
  private async toStoredFields(dto: CreatePlayerDto) {
    if (Buffer.byteLength(JSON.stringify(dto ?? {})) > GUEST_SHEET_MAX_BYTES) {
      throw new PayloadTooLargeException('Guest sheet too large');
    }
    const { builderAnswers, builderLevel, rulesetId, ...playerData } = dto;
    const resolvedRulesetId = await this.rulesetReference.idForCreate(
      dto.gameSystem,
      rulesetId,
    );
    const document = new this.characterModel.discriminators['player']({
      ...playerData,
      groups: [],
      createdBy: VALIDATION_OWNER,
    });
    try {
      await document.validate();
    } catch (error) {
      if (error instanceof MongooseError.ValidationError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const sheet = document.toObject() as Record<string, unknown>;
    for (const key of STRIPPED_SHEET_KEYS) delete sheet[key];
    const builder =
      builderAnswers && builderLevel
        ? { builderAnswers, builderLevel }
        : { builderAnswers: null, builderLevel: null };
    return {
      sheet,
      rulesetId: resolvedRulesetId
        ? new Types.ObjectId(String(resolvedRulesetId))
        : null,
      ...builder,
    };
  }
}
