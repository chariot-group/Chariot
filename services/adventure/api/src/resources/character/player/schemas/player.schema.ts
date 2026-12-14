import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { Progression } from '@/resources/character/player/schemas/progression/progression.schema';
import { Class } from '@/resources/character/player/schemas/class/class.schema';
import { PlayerProfile } from '@/resources/character/player/schemas/profile/player-profile.schema';
import { PlayerStats } from '@/resources/character/player/schemas/stats/player-stats.schema';
import { DeathSaves } from '@/resources/character/player/schemas/stats/death-saves.schema';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from '@/resources/character/core/schemas/actions/action.schema';

export type PlayerDocument = Player & Document;

@Schema()
export class Player extends Character {
  /** @see FR-game-system — Ruleset reference (immutable, defaults to the published ruleset of the game system) */
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    required: false,
    nullable: true,
  })
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Ruleset', default: null })
  rulesetId?: mongoose.Types.ObjectId | null;

  /**
   * Builder answers stored at creation and replaced at each applied level-up (builder input only, never the sheet).
   * Not selected by default: read only by the owner through the level-up endpoints.
   * @see FR-character-level-up-draft — Stored builder choices
   */
  @Prop({ type: mongoose.Schema.Types.Mixed, default: null, select: false })
  builderAnswers?: Record<string, unknown> | null;

  /** Level covered by `builderAnswers` (`null` for a character created without the builder). @see FR-character-level-up-draft */
  @ApiProperty({ example: 4, required: false, nullable: true })
  @Prop({ type: Number, default: null, min: 1, max: 20 })
  builderLevel?: number | null;

  @ApiProperty({ type: [Action] })
  @Prop({ type: [Action], default: [] })
  actions: Action[];

  @ApiProperty({ example: true })
  @Prop({ required: false, default: false })
  inspiration: boolean;

  @ApiProperty({ type: Progression })
  @Prop({ type: Progression, default: {} })
  progression: Progression;

  @ApiProperty({ type: [Class] })
  @Prop({ type: [Class], default: [] })
  class: Class[];

  @ApiProperty({ type: PlayerProfile })
  @Prop({ type: PlayerProfile, default: {} })
  profile: PlayerProfile;

  @ApiProperty({ type: PlayerStats })
  @Prop({ type: PlayerStats, default: {} })
  stats: PlayerStats;

  @ApiProperty({
    example: 0,
    description:
      'Exhaustion level (0-6): 0=None, 1=Disadvantage on ability checks, 2=Speed halved, 3=Disadvantage on attack rolls and saving throws, 4=Hit point maximum halved, 5=Speed reduced to 0, 6=Death',
    minimum: 0,
    maximum: 6,
  })
  @Prop({ default: 0, min: 0, max: 6 })
  exhaustionLevel: number;

  @ApiProperty({ type: DeathSaves })
  @Prop({ type: DeathSaves, default: { successes: 0, failures: 0 } })
  deathSaves: DeathSaves;
}

export const PlayerSchema = SchemaFactory.createForClass(Player);
