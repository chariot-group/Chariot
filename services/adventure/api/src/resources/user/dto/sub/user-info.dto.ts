import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsNumber, ValidateNested } from 'class-validator';
import { SUPPORTED_LOCALES } from '@/common/constants/locale.constant';
import { HistoryDto } from '@/resources/user/dto/sub/history.dto';
import { Type } from 'class-transformer';
import { AccountStatusDto } from '@/resources/user/dto/sub/account-status.dto';

export class UserInfoDto {
  @ApiProperty({
    description: 'Keycloak unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  keycloakId: string;

  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Username',
    example: 'john_doe',
  })
  username: string;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
    required: false,
  })
  firstName?: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
    required: false,
  })
  lastName?: string;

  @ApiProperty({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
    pattern: '^https?://.+\\.(jpg|jpeg|png|gif|webp)$',
    required: false,
    nullable: true,
  })
  avatar?: string;

  @ApiProperty({ example: 500 })
  @IsNotEmpty()
  @IsNumber()
  balance: number;

  @ApiProperty({ type: [HistoryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HistoryDto)
  history: HistoryDto[];

  @ApiProperty({
    description: 'User preferred UI locale',
    example: 'fr',
    enum: SUPPORTED_LOCALES,
    required: false,
  })
  preferredLocale?: string;

  @ApiProperty({
    description: 'User preferred measurement unit',
    example: 'metric',
    enum: ['metric', 'imperial'],
    required: false,
  })
  preferredMeasurementUnit?: string;

  @ApiProperty({
    description: 'Show both metric and imperial units simultaneously',
    example: false,
    required: false,
  })
  showBothUnits?: boolean;

  @ApiProperty({
    description:
      'Show the help buttons of the character sheet fields (FR-character-field-help)',
    example: true,
  })
  showFieldHelp: boolean;

  @ApiProperty({
    description: 'Newsletter consent (FR-profile-gdpr)',
    example: false,
  })
  newsletterOptIn: boolean;

  @ApiProperty({
    description:
      'Date of the last newsletter consent change, null if never opted in',
    example: null,
    required: false,
    nullable: true,
    type: Date,
  })
  newsletterConsentAt: Date | null;

  @ApiProperty({
    description:
      'Account gate conditions (FR-user-profile-keycloak: Irregular account regularization)',
    type: AccountStatusDto,
  })
  accountStatus: AccountStatusDto;
}
