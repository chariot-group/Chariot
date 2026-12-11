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
import { GuestCharacterController } from '@/resources/character/player/guest/guest-character.controller';
import { GuestCharacterService } from '@/resources/character/player/guest/guest-character.service';
import {
  GuestCharacter,
  GuestCharacterSchema,
} from '@/resources/character/player/guest/schemas/guest-character.schema';

@Module({
  controllers: [PlayerController, LevelUpController, GuestCharacterController],
  providers: [
    PlayerService,
    CharacterService,
    LevelUpService,
    GuestCharacterService,
  ],
  imports: [
    RulesetModule,
    SessionAccessModule,
    MongooseModule.forFeature([
      { name: Group.name, schema: GroupSchema },
      { name: Character.name, schema: CharacterSchema },
      { name: LevelUpDraft.name, schema: LevelUpDraftSchema },
      { name: GuestCharacter.name, schema: GuestCharacterSchema },
    ]),
  ],
})
export class PlayerModule {}
