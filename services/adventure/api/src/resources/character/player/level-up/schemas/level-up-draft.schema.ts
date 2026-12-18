import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types } from 'mongoose';

export type LevelUpDraftDocument = LevelUpDraft & Document;

/**
 * Level-up draft of a player character: the builder answers of the next level, kept apart from the sheet so it is
 * never returned with the character (GM, session payloads, PDF export).
 * @see FR-character-level-up-draft — Draft
 */
@Schema({ collection: 'level_up_drafts', timestamps: true })
export class LevelUpDraft {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character',
    required: true,
    unique: true,
  })
  characterId: Types.ObjectId;

  @Prop({ type: String, required: true })
  createdBy: string;

  /** Level covered by the stored builder answers when the draft was built; the draft targets `baseLevel + 1`. */
  @Prop({ type: Number, required: true, min: 1, max: 19 })
  baseLevel: number;

  /** Answers of the level-up pages only (merged with the stored answers when applied). */
  @Prop({ type: mongoose.Schema.Types.Mixed, required: true })
  answers: Record<string, unknown>;

  /** Base answers rebuilt from the sheet (character without stored answers), kept so preview and validation agree. */
  @Prop({ type: mongoose.Schema.Types.Mixed, default: null })
  baseAnswers?: Record<string, unknown> | null;

  updatedAt?: Date;
}

export const LevelUpDraftSchema = SchemaFactory.createForClass(LevelUpDraft);
