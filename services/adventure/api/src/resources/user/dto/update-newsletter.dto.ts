import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  NEWSLETTER_COMMENT_MAX_LENGTH,
  NEWSLETTER_UNSUBSCRIBE_REASONS,
} from '@/resources/user/newsletter-consent';

/**
 * Newsletter subscription change from the profile switch (FR-profile-gdpr). Cross-field rules
 * (reasons only on opt-out, « other » ⇔ comment) are checked by the service.
 */
export class UpdateNewsletterDto {
  @ApiProperty({ description: 'Requested subscription state', example: false })
  @IsBoolean()
  optIn: boolean;

  @ApiProperty({
    description: 'Optional opt-out reasons',
    enum: NEWSLETTER_UNSUBSCRIBE_REASONS,
    isArray: true,
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(NEWSLETTER_UNSUBSCRIBE_REASONS.length)
  @IsIn(NEWSLETTER_UNSUBSCRIBE_REASONS, { each: true })
  reasons?: string[];

  @ApiProperty({
    description: 'Free text, required with the « other » reason',
    maxLength: NEWSLETTER_COMMENT_MAX_LENGTH,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(NEWSLETTER_COMMENT_MAX_LENGTH)
  comment?: string;
}
