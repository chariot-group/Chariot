import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { IResponse } from '@/common/dtos/reponse.dto';
import { DEFAULT_GAME_SYSTEM } from '@/common/constants/game-system.constant';
import {
  LevelUpDraft,
  LevelUpDraftDocument,
} from '@/resources/character/player/level-up/schemas/level-up-draft.schema';
import { SaveLevelUpDraftDto } from '@/resources/character/player/level-up/dto/save-level-up-draft.dto';
import { ApplyLevelUpDto } from '@/resources/character/player/level-up/dto/apply-level-up.dto';

/** Highest character level of the `dnd5e-2014` ruleset (`characterLevel` formula). */
export const MAX_CHARACTER_LEVEL = 20;

export type LevelUpUnavailableReason = 'max-level';

/** Where the builder takes the answers of the levels already reached. */
export type LevelUpAnswersSource = 'stored' | 'sheet';

export type LevelUpDraftView = {
  baseLevel: number;
  answers: Record<string, unknown>;
  /** Base answers rebuilt from the sheet when the draft was built (`sheet` source). */
  baseAnswers: Record<string, unknown> | null;
  updatedAt: Date | null;
  stale: boolean;
};

export type LevelUpStatus = {
  /** Ruleset the character was built with (the builder resolves its published version). */
  rulesetId: string | null;
  /** Game system of the sheet, `DND_5E` when a legacy sheet has none. */
  gameSystem: string;
  builderLevel: number | null;
  /** Global level of the sheet: the level-up targets `characterLevel + 1`. */
  characterLevel: number;
  /** `stored`: the stored answers cover the current level; `sheet`: the builder rebuilds them from the sheet. */
  answersSource: LevelUpAnswersSource;
  /** Stored answers, only when they cover the current level. */
  builderAnswers: Record<string, unknown> | null;
  unavailableReason: LevelUpUnavailableReason | null;
  draft: LevelUpDraftView | null;
};

type OwnedPlayer = {
  _id: Types.ObjectId;
  kind?: string;
  createdBy?: string;
  deletedAt?: Date | null;
  builderAnswers?: Record<string, unknown> | null;
  builderLevel?: number | null;
  rulesetId?: Types.ObjectId | null;
  gameSystem?: string;
  progression?: { level?: number };
};

const levelOf = (player: Pick<OwnedPlayer, 'progression'>) =>
  player.progression?.level ?? 1;

/** Stored answers are replayed only when they cover the current level; otherwise they are rebuilt from the sheet. */
export function answersSourceOf(
  player: Pick<OwnedPlayer, 'builderAnswers' | 'builderLevel' | 'progression'>,
): LevelUpAnswersSource {
  return player.builderAnswers && player.builderLevel === levelOf(player)
    ? 'stored'
    : 'sheet';
}

/** Why the next level cannot be prepared or applied, `null` when it can. */
export function levelUpUnavailableReason(
  player: Pick<OwnedPlayer, 'progression'>,
): LevelUpUnavailableReason | null {
  return levelOf(player) >= MAX_CHARACTER_LEVEL ? 'max-level' : null;
}

/**
 * Level-up draft of a player character: prepared with the builder, stored apart from the sheet, applied on demand.
 * Every operation is reserved to the character owner.
 * @see FR-character-level-up-draft
 */
@Injectable()
export class LevelUpService {
  private readonly logger = new Logger(LevelUpService.name);

  constructor(
    @InjectModel(Character.name)
    private readonly characterModel: Model<Character>,
    @InjectModel(LevelUpDraft.name)
    private readonly draftModel: Model<LevelUpDraftDocument>,
  ) {}

  private async ownedPlayer(
    id: Types.ObjectId,
    userId: string,
  ): Promise<OwnedPlayer> {
    const player = (await this.characterModel
      .findById(id)
      .select('+builderAnswers')
      .lean()
      .exec()) as unknown as OwnedPlayer | null;
    if (!player) throw new NotFoundException(`Player #${id} not found`);
    if (player.deletedAt) throw new GoneException(`Player #${id} is gone`);
    if (player.kind !== 'player')
      throw new BadRequestException(`Character #${id} is not a player`);
    if (player.createdBy !== userId)
      throw new ForbiddenException('Only the owner can level up a character');
    return player;
  }

  private toView(
    draft: LevelUpDraft | null,
    player: OwnedPlayer,
  ): LevelUpDraftView | null {
    if (!draft) return null;
    return {
      baseLevel: draft.baseLevel,
      answers: draft.answers,
      baseAnswers: draft.baseAnswers ?? null,
      updatedAt: draft.updatedAt ?? null,
      stale:
        draft.baseLevel !== levelOf(player) ||
        levelUpUnavailableReason(player) !== null,
    };
  }

  async getStatus(
    id: Types.ObjectId,
    userId: string,
  ): Promise<IResponse<LevelUpStatus>> {
    const player = await this.ownedPlayer(id, userId);
    const draft = await this.draftModel
      .findOne({ characterId: id })
      .lean()
      .exec();
    const answersSource = answersSourceOf(player);
    return {
      message: `Level-up status of #${id}`,
      data: {
        rulesetId: player.rulesetId ? player.rulesetId.toString() : null,
        // Legacy sheets have no game system: same default as the character serializer (FR-game-system).
        gameSystem: player.gameSystem ?? DEFAULT_GAME_SYSTEM,
        builderLevel: player.builderLevel ?? null,
        characterLevel: levelOf(player),
        answersSource,
        builderAnswers:
          answersSource === 'stored' ? (player.builderAnswers ?? null) : null,
        unavailableReason: levelUpUnavailableReason(player),
        draft: this.toView(draft as LevelUpDraft | null, player),
      },
    };
  }

  async saveDraft(
    id: Types.ObjectId,
    userId: string,
    dto: SaveLevelUpDraftDto,
  ): Promise<IResponse<LevelUpDraftView>> {
    const player = await this.ownedPlayer(id, userId);
    const reason = levelUpUnavailableReason(player);
    if (reason) throw new ConflictException(`Level-up unavailable: ${reason}`);
    if (dto.baseLevel !== levelOf(player))
      throw new ConflictException(
        'The draft does not start from the current level',
      );
    const fromSheet = answersSourceOf(player) === 'sheet';
    if (fromSheet && !dto.baseAnswers)
      throw new BadRequestException(
        'Base answers rebuilt from the sheet are required',
      );

    const draft = await this.draftModel
      .findOneAndUpdate(
        { characterId: id },
        {
          characterId: id,
          createdBy: userId,
          baseLevel: dto.baseLevel,
          answers: dto.answers,
          // Stored answers are read from the character; rebuilt ones travel with the draft.
          baseAnswers: fromSheet ? dto.baseAnswers : null,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .lean()
      .exec();
    this.logger.log(`Level-up draft of #${id} saved`);
    return {
      message: `Level-up draft of #${id} saved`,
      data: this.toView(draft as LevelUpDraft, player),
    };
  }

  async deleteDraft(
    id: Types.ObjectId,
    userId: string,
  ): Promise<IResponse<null>> {
    await this.ownedPlayer(id, userId);
    await this.draftModel.deleteOne({ characterId: id }).exec();
    return { message: `Level-up draft of #${id} deleted`, data: null };
  }

  /**
   * Writes the level gains, the new builder answers and level in one update guarded on the level the draft starts
   * from (a concurrent change matches nothing and changes nothing), then removes the draft.
   */
  async apply(
    id: Types.ObjectId,
    userId: string,
    dto: ApplyLevelUpDto,
  ): Promise<IResponse<Character>> {
    const player = await this.ownedPlayer(id, userId);
    const draft = await this.draftModel
      .findOne({ characterId: id })
      .lean()
      .exec();
    if (!draft) throw new NotFoundException(`No level-up draft for #${id}`);
    const view = this.toView(draft as LevelUpDraft, player);
    if (view.stale || dto.baseLevel !== draft.baseLevel)
      throw new ConflictException('The level-up draft is stale');

    const nextLevel = dto.baseLevel + 1;
    // The sheet may not move the character elsewhere nor set another level than the next one.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { groups, progression, ...sheet } = dto.sheet;
    const result = await this.characterModel.discriminators['player']
      .updateOne(
        { _id: id, 'progression.level': dto.baseLevel, deletedAt: null },
        {
          ...sheet,
          'progression.level': nextLevel,
          builderAnswers: dto.builderAnswers,
          builderLevel: nextLevel,
        },
      )
      .exec();
    if (result.matchedCount === 0)
      throw new ConflictException('The character changed since the draft');

    await this.draftModel.deleteOne({ characterId: id }).exec();
    const updated = await this.characterModel
      .findById(id)
      .populate('groups')
      .exec();
    this.logger.log(`Player #${id} levelled up to ${nextLevel}`);
    return {
      message: `Player #${id} levelled up to ${nextLevel}`,
      data: updated,
    };
  }
}
