import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import mongoose from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { SUPPORTED_LOCALES } from '@/common/constants/locale.constant';
import { History } from '@/resources/user/schemas/sub/history.schema';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @Prop({ type: mongoose.Schema.Types.ObjectId, auto: true })
  _id: mongoose.Schema.Types.ObjectId;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' })
  @Prop({
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function (v: string) {
        // Validation UUID v4 (format Keycloak ID)
        return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          v,
        );
      },
      message: (props) => `${props.value} is not a valid Keycloak ID !`,
    },
  })
  keycloakId: string;

  @ApiProperty({ example: 500 })
  @Prop({ required: true, default: 0 })
  balance: number;

  @ApiProperty({ type: [History] })
  @Prop({ type: [History], default: [] })
  history: History[];

  @ApiProperty({
    example: 'fr',
    description: 'User preferred UI locale',
    enum: SUPPORTED_LOCALES,
    required: false,
  })
  @Prop({
    type: String,
    enum: SUPPORTED_LOCALES,
    required: false,
  })
  preferredLocale?: string;

  @ApiProperty({
    example: 'metric',
    description: 'User preferred measurement unit',
    enum: ['metric', 'imperial'],
    required: false,
  })
  @Prop({ type: String, enum: ['metric', 'imperial'], required: false })
  preferredMeasurementUnit?: string;

  @ApiProperty({
    example: false,
    description: 'Show both metric and imperial units simultaneously',
    required: false,
  })
  @Prop({ type: Boolean, required: false, default: false })
  showBothUnits?: boolean;

  /** Newsletter consent, source of truth for any mailing tool (FR-profile-gdpr). */
  @Prop({ type: Boolean, required: false, default: false })
  newsletterOptIn?: boolean;

  /** Character sheet field help shown (FR-character-field-help); existing accounts default to on. */
  @Prop({ type: Boolean, required: false, default: true })
  showFieldHelp?: boolean;

  /** Date of the last newsletter consent change; null when never opted in. */
  @Prop({ type: Date, required: false, default: null })
  newsletterConsentAt?: Date | null;

  /** Last verification e-mail sent, for the resend cooldown (FR-user-email-verification). */
  @Prop({ type: Date, required: false })
  verificationEmailSentAt?: Date;

  /** Last Keycloak authentication time (`auth_time`) seen on an API call (FR-admin-user-directory). */
  @Prop({ type: Date, required: false, default: null })
  lastLoginAt?: Date | null;

  /**
   * Last authenticated API call, written at most once per hour.
   * @see FR-admin-user-directory, FR-admin-business-kpis (Acquired Accounts Drill-Down)
   */
  @ApiProperty({
    example: '2026-12-01T10:00:00.000Z',
    description: 'Last authenticated API call, written at most once per hour',
    required: false,
    nullable: true,
  })
  @Prop({ type: Date, required: false, default: null })
  lastSeenAt?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
