import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';

export class UpdatePlayerDto extends PartialType(
  OmitType(CreatePlayerDto, [
    'gameSystem',
    'rulesetId',
    // Changed only by an applied level-up (FR-character-level-up-draft).
    'builderAnswers',
    'builderLevel',
  ] as const),
) {}
