import {
  BadRequestException,
  GoneException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';
import { UpdatePlayerDto } from '@/resources/character/player/dto/update-player.dto';
import { Model, SortOrder, Types } from 'mongoose';
import { Group, GroupDocument } from '@/resources/group/schemas/group.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { IPaginatedResponse, IResponse } from '@/common/dtos/reponse.dto';
import {
  Player,
  PlayerDocument,
} from '@/resources/character/player/schemas/player.schema';
import { RulesetReferenceService } from '@/resources/ruleset/reference/ruleset-reference.service';

@Injectable()
export class PlayerService {
  constructor(
    @InjectModel(Character.name)
    private characterModel: Model<Character>,
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    private readonly rulesetReference: RulesetReferenceService,
  ) {}

  private readonly SERVICE_NAME = PlayerService.name;
  private readonly logger = new Logger(this.SERVICE_NAME);

  private groupRefToIdString(
    ref: Types.ObjectId | Pick<GroupDocument, '_id'>,
  ): string {
    return ref instanceof Types.ObjectId ? ref.toString() : ref._id.toString();
  }

  async create(
    createPlayerDto: CreatePlayerDto,
    userId: string,
  ): Promise<IResponse<Player>> {
    try {
      if (createPlayerDto.groups) {
        for (const groupId of createPlayerDto.groups) {
          if (!Types.ObjectId.isValid(groupId)) {
            throw new BadRequestException(
              `Invalid group ID format: #${groupId}`,
            );
          }
        }
      }

      const start: number = Date.now();
      const rulesetId = await this.rulesetReference.idForCreate(
        createPlayerDto.gameSystem,
        createPlayerDto.rulesetId,
      );
      const { builderAnswers, builderLevel, ...playerData } = createPlayerDto;
      // Answers are kept only with the level they cover (FR-character-level-up-draft — Stored builder choices).
      const builder =
        builderAnswers && builderLevel
          ? { builderAnswers, builderLevel }
          : { builderAnswers: null, builderLevel: null };
      const newPlayer: PlayerDocument = new this.characterModel.discriminators[
        'player'
      ]({
        ...playerData,
        ...builder,
        rulesetId,
        createdBy: userId,
      });
      const savedPlayer: Player = await newPlayer.save();
      await this.groupModel.updateMany(
        {
          _id: {
            $in:
              createPlayerDto.groups && createPlayerDto.groups.map((id) => id),
          },
        },
        { $addToSet: { characters: savedPlayer._id } },
      );

      const end: number = Date.now();

      const message: string = `Player created in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);
      return {
        message,
        data: savedPlayer,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      let message: string = `Error creating Player: ${error.message}`;
      this.logger.error(message);
      throw new InternalServerErrorException(message);
    }
  }

  async update(
    id: Types.ObjectId,
    updatePlayerDto: UpdatePlayerDto,
  ): Promise<IResponse<Character>> {
    try {
      let { groups, ...playerData } = updatePlayerDto;

      let player: Character = await this.characterModel.findById(id).exec();

      //Vérification ids characters
      if (groups) {
        const groupCheckPromises: Promise<GroupDocument | null>[] = groups.map(
          (groupId) => this.groupModel.findById(groupId).exec(),
        );
        const groupCheckResults: (GroupDocument | null)[] =
          await Promise.all(groupCheckPromises);
        const invalidGroups: (GroupDocument | null)[] =
          groupCheckResults.filter((group) => !group);
        if (invalidGroups.length > 0) {
          const invalidPlayerIds: string[] = groups.filter(
            (_, index) => !groupCheckResults[index],
          );
          const message: string = `Invalid group IDs: ${invalidPlayerIds.join(', ')}`;
          this.logger.debug(message, this.SERVICE_NAME);
          throw new BadRequestException(message);
        }

        const goneGroups: (GroupDocument | null)[] = groupCheckResults.filter(
          (group) => group.deletedAt,
        );
        if (goneGroups.length > 0) {
          const goneGroupIds: string[] = goneGroups.map((group) =>
            group._id.toString(),
          );
          const message: string = `Gone group IDs: #${goneGroupIds.join(', #')}`;
          this.logger.debug(message, this.SERVICE_NAME);
          throw new GoneException(message);
        }
      } else {
        groups = player.groups.map((group) => this.groupRefToIdString(group));
      }

      const groupsToRemove = player.groups.filter(
        (oldGroups) =>
          !groups.some(
            (newGroups) => newGroups === this.groupRefToIdString(oldGroups),
          ),
      );

      const start: number = Date.now();
      const playerUpdate = await this.characterModel.discriminators['player']
        .updateOne(
          { _id: id },
          {
            ...playerData,
            groups,
          },
        )
        .exec();
      player = await this.characterModel.findById(id).populate('groups').exec();

      await this.groupModel.updateMany(
        { _id: { $in: groups.map((id) => id) } },
        { $addToSet: { characters: id } },
      );
      await this.groupModel.updateMany(
        { _id: { $in: groupsToRemove } },
        { $pull: { characters: id } },
      );

      const end: number = Date.now();

      if (playerUpdate.matchedCount === 0) {
        const message: string = `Player #${id} not found`;
        this.logger.debug(message, this.SERVICE_NAME);
        throw new NotFoundException(message);
      }

      const message = `Player #${id} update in ${end - start}ms`;
      this.logger.log(message, this.SERVICE_NAME);
      return {
        message,
        data: player,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message: string = `Error while updating #${id} Player: ${error.message}`;
      this.logger.error(message, null, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }

  async findPlayersWithoutGroup(
    userId: string,
    query: { page?: number; offset?: number; sort?: string },
  ): Promise<IPaginatedResponse<Character[]>> {
    try {
      const { page = 1, offset = 10 } = query;
      let sort: { [key: string]: SortOrder } = { updatedAt: 'asc' };
      if (query.sort) {
        if (query.sort.startsWith('-')) {
          sort[query.sort.substring(1)] = 'desc';
        } else {
          sort[query.sort] = 'asc';
        }
      }
      const skip: number = (page - 1) * offset;
      const filters = {
        kind: 'player',
        createdBy: userId,
        $or: [{ groups: { $exists: false } }, { groups: { $size: 0 } }],
        deletedAt: null,
      };

      const start: number = Date.now();
      const players: Character[] = await this.characterModel
        .find(filters)
        .limit(offset)
        .skip(skip)
        .sort(sort)
        .exec();

      const totalItems: number =
        await this.characterModel.countDocuments(filters);

      const end: number = Date.now();
      const message: string = `Players found in in ${end - start}ms`;
      this.logger.debug(message, this.SERVICE_NAME);

      return {
        message,
        data: players,
        pagination: {
          page,
          offset,
          totalItems,
        },
      };
    } catch (error) {
      const message: string = `Error retrieving players without group: ${error.message}`;
      this.logger.error(message, null, this.SERVICE_NAME);
      throw new InternalServerErrorException(message);
    }
  }
}
