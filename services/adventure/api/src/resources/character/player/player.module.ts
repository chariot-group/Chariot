import { Module } from '@nestjs/common';
import { RulesetModule } from '@/resources/ruleset/ruleset.module';
import { PlayerService } from '@/resources/character/player/player.service';
import { PlayerController } from '@/resources/character/player/player.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Group, GroupSchema } from '@/resources/group/schemas/group.schema';
import { CharacterService } from '@/resources/character/character.service';
import {
  Character,
  CharacterSchema,
} from '@/resources/character/core/schemas/character.schema';
import { SessionAccessModule } from '@/common/session/session-access.module';
import { LevelUpController } from '@/resources/character/player/level-up/level-up.controller';
import { LevelUpService } from '@/resources/character/player/level-up/level-up.service';
import {
  LevelUpDraft,
  LevelUpDraftSchema,
} from '@/resources/character/player/level-up/schemas/level-up-draft.schema';

@Module({
  controllers: [PlayerController, LevelUpController],
  providers: [PlayerService, CharacterService, LevelUpService],
  imports: [
    RulesetModule,
    SessionAccessModule,
    MongooseModule.forFeature([
      { name: Group.name, schema: GroupSchema },
      { name: Character.name, schema: CharacterSchema },
      { name: LevelUpDraft.name, schema: LevelUpDraftSchema },
    ]),
  ],
})
export class PlayerModule {}
