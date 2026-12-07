import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsMongoId,
  IsOptional,
  IsUUID,
} from 'class-validator';

export const ADMIN_LOOKUP_MAX_IDS = 1000;

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
export class AdminLookupDto {
  @ApiProperty({
    type: [String],
    required: false,
    description: 'Keycloak user IDs (max 1000)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ADMIN_LOOKUP_MAX_IDS)
  @IsUUID('all', { each: true })
  userIds?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Character IDs (max 1000)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ADMIN_LOOKUP_MAX_IDS)
  @IsMongoId({ each: true })
  characterIds?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Campaign IDs (max 1000)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ADMIN_LOOKUP_MAX_IDS)
  @IsMongoId({ each: true })
  campaignIds?: string[];
}
