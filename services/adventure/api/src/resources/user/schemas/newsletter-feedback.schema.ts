import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';
import {
  NEWSLETTER_UNSUBSCRIBE_REASONS,
  NewsletterUnsubscribeReason,
} from '@/resources/user/newsletter-consent';

export type NewsletterFeedbackDocument = NewsletterFeedback & Document;

/**
 * One confirmed newsletter opt-out with its optional reasons, never overwritten (FR-profile-gdpr).
 * Personal data: part of the profile export.
 */
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class NewsletterFeedback {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' })
  @Prop({ type: String, required: true, index: true })
  keycloakId: string;

  @ApiProperty({
    enum: NEWSLETTER_UNSUBSCRIBE_REASONS,
    isArray: true,
    example: ['too-many-emails'],
  })
  @Prop({
    type: [String],
    enum: NEWSLETTER_UNSUBSCRIBE_REASONS,
    default: [],
  })
  reasons: NewsletterUnsubscribeReason[];

  @ApiProperty({ example: null, nullable: true })
  @Prop({ type: String, default: null })
  comment: string | null;

  @ApiProperty({ example: '2026-12-02T10:00:00.000Z' })
  createdAt?: Date;
}

export const NewsletterFeedbackSchema =
  SchemaFactory.createForClass(NewsletterFeedback);
