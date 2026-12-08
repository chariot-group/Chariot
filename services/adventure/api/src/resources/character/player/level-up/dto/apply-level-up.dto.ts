import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsObject, Max, Min, ValidateNested } from 'class-validator';
import { UpdatePlayerDto } from '@/resources/character/player/dto/update-player.dto';

/** @see FR-character-level-up-draft — Applying */
export class ApplyLevelUpDto {
  @ApiProperty({ example: 4, description: 'Level before the level-up' })
  @IsInt()
  @Min(1)
  @Max(19)
  baseLevel: number;

  @ApiProperty({
    type: Object,
    description: 'Stored builder answers merged with the draft answers',
  })
  @IsObject()
  builderAnswers: Record<string, unknown>;

  @ApiProperty({
    type: UpdatePlayerDto,
    description: 'Sheet fields changed by the level gains',
  })
  @ValidateNested()
  @Type(() => UpdatePlayerDto)
  sheet: UpdatePlayerDto;
}
