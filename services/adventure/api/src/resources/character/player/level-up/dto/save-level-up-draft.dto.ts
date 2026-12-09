import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsObject, IsOptional, Max, Min } from 'class-validator';

/** @see FR-character-level-up-draft — Draft */
export class SaveLevelUpDraftDto {
  @ApiProperty({ example: 4, description: 'Level the draft starts from' })
  @IsInt()
  @Min(1)
  @Max(19)
  baseLevel: number;

  @ApiProperty({ type: Object, description: 'Answers of the level-up pages' })
  @IsObject()
  answers: Record<string, unknown>;

  @ApiProperty({
    type: Object,
    required: false,
    description:
      'Base answers rebuilt from the sheet (character without stored answers)',
  })
  @IsOptional()
  @IsObject()
  baseAnswers?: Record<string, unknown>;
}
