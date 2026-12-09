import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types } from 'mongoose';

export type GuestCharacterDocument = GuestCharacter & Document;

/**
 * Player sheet built without an account, reachable only through its unguessable link (the PDF QR code), kept for
 * life until a signed-in user saves it to their account.
 * @see FR-character-builder-guest — Guest sheet
 */
@Schema({ collection: 'guest_characters', timestamps: true })
export class GuestCharacter {
  /** SHA-256 of the link token: the token itself is never stored. */
  @Prop({ type: String, required: true, unique: true })
  tokenHash: string;

  /** Projected `Player` sheet, normalized by the Player schema (defaults applied), without owner nor groups. */
  @Prop({ type: mongoose.Schema.Types.Mixed, required: true })
  sheet: Record<string, unknown>;

  @Prop({ type: mongoose.Schema.Types.ObjectId, default: null })
  rulesetId?: Types.ObjectId | null;

  /** Builder answers and the level they cover (FR-character-level-up-draft — Stored builder choices). */
  @Prop({ type: mongoose.Schema.Types.Mixed, default: null })
  builderAnswers?: Record<string, unknown> | null;

  @Prop({ type: Number, default: null })
  builderLevel?: number | null;

  /** Account holding the save while it runs: a guest sheet is saved at most once. */
  @Prop({ type: String, default: null })
  savingBy?: string | null;

  /** Character created from this guest sheet; its link then redirects to it. */
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character',
    default: null,
  })
  characterId?: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  savedAt?: Date | null;
}

export const GuestCharacterSchema =
  SchemaFactory.createForClass(GuestCharacter);
