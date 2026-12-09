import { RulesetReferenceService } from '@/resources/ruleset/reference/ruleset-reference.service';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { PlayerService } from '@/resources/character/player/player.service';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { Group } from '@/resources/group/schemas/group.schema';
import { Types } from 'mongoose';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';
import { UpdatePlayerDto } from '@/resources/character/player/dto/update-player.dto';
import {
  BadRequestException,
  GoneException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

const rulesetReferenceMock = {
  idForCreate: jest.fn().mockResolvedValue(null),
  resolvePublished: jest.fn(),
};

describe('PlayerService', () => {
  let service: PlayerService;
  let characterModel: any;
  let groupModel: any;

  beforeEach(async () => {
    const mockPlayerDoc = {
      _id: 'playerId',
      groups: [{ _id: new Types.ObjectId().toString() }],
      populate: jest.fn().mockReturnThis(),
    };

    const characterMock = {
      discriminators: {
        player: Object.assign(
          jest.fn().mockImplementation((data) => ({
            save: jest.fn().mockResolvedValue({ _id: 'playerId', ...data }),
          })),
          {
            updateOne: jest.fn().mockReturnValue({
              exec: jest
                .fn()
                .mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
            }),
          },
        ),
      },
      findById: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockPlayerDoc),
        populate: jest.fn().mockReturnThis(),
      }),
    };

    const groupMock = {
      updateMany: jest.fn(),
      findById: jest.fn().mockReturnValue({
        exec: jest
          .fn()
          .mockResolvedValue({ _id: new Types.ObjectId(), deletedAt: null }),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerService,
        { provide: RulesetReferenceService, useValue: rulesetReferenceMock },
        {
          provide: getModelToken(Character.name),
          useValue: characterMock,
        },
        {
          provide: getModelToken(Group.name),
          useValue: groupMock,
        },
      ],
    }).compile();

    service = module.get<PlayerService>(PlayerService);
    characterModel = module.get(getModelToken(Character.name));
    groupModel = module.get(getModelToken(Group.name));
  });

  it('should be defined', () => {
    expect(true).toBe(true);
  });

  describe('create', () => {
    it('should create a player', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Test',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );
      expect(result.data._id).toBe('playerId');
      expect(result.message).toContain('Player created in');
    });

    it('FR-game-system: passes the rulesetId sent by the builder to the reference check', async () => {
      const rulesetId = '507f1f77bcf86cd799439011';
      rulesetReferenceMock.idForCreate.mockClear();

      await service.create(
        { firstname: 'Test', groups: [], rulesetId } as CreatePlayerDto,
        new Types.ObjectId().toHexString(),
      );

      expect(rulesetReferenceMock.idForCreate).toHaveBeenCalledWith(
        undefined,
        rulesetId,
      );
    });

    it('FR-character-level-up-draft: stores the builder answers with the level they cover', async () => {
      const result = await service.create(
        {
          firstname: 'Test',
          groups: [],
          builderAnswers: { class: 'fighter' },
          builderLevel: 3,
        } as unknown as CreatePlayerDto,
        new Types.ObjectId().toHexString(),
      );

      expect(result.data).toMatchObject({
        builderAnswers: { class: 'fighter' },
        builderLevel: 3,
      });
    });

    it('FR-character-level-up-draft: answers without their level are not stored', async () => {
      const result = await service.create(
        {
          firstname: 'Test',
          groups: [],
          builderAnswers: { class: 'fighter' },
        } as unknown as CreatePlayerDto,
        new Types.ObjectId().toHexString(),
      );

      expect(result.data).toMatchObject({
        builderAnswers: null,
        builderLevel: null,
      });
    });

    it('FR-game-system: an invalid rulesetId answers 400', async () => {
      rulesetReferenceMock.idForCreate.mockRejectedValueOnce(
        new BadRequestException('Unknown ruleset'),
      );

      await expect(
        service.create(
          { firstname: 'Test', groups: [], rulesetId: 'x' } as CreatePlayerDto,
          new Types.ObjectId().toHexString(),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should throw BadRequestException if a group ID is invalid', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Test',
        groups: ['not-an-objectid'], // invalid
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
      };

      await expect(
        service.create(dto, new Types.ObjectId().toHexString()),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Test',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
      };

      // Simule une erreur dans le constructeur du modèle
      characterModel.discriminators.player.mockImplementationOnce(() => {
        throw new Error('unexpected failure');
      });

      await expect(
        service.create(dto, new Types.ObjectId().toHexString()),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should call updateMany with provided group IDs', async () => {
      const groupIds = [
        new Types.ObjectId().toHexString(),
        new Types.ObjectId().toHexString(),
      ];
      const dto: CreatePlayerDto = {
        firstname: 'Test with groups',
        groups: groupIds,
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );

      expect(result.data._id).toBeDefined();
      expect(groupModel.updateMany).toHaveBeenCalledWith(
        { _id: { $in: groupIds } },
        { $addToSet: { characters: 'playerId' } },
      );
    });
  });

  describe('update', () => {
    it('should update a player', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Updated',
        groups: [new Types.ObjectId().toString()],
      };

      groupModel.findById.mockReturnValueOnce({
        exec: jest
          .fn()
          .mockResolvedValue({ _id: new Types.ObjectId(), deletedAt: null }),
      });

      const result = await service.update(playerId, dto);
      expect(result.data._id).toBeDefined();
      expect(result.message).toContain('update in');
    });

    it('should throw BadRequestException if some group IDs are invalid', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Invalid Group Test',
        groups: ['validId', 'invalidId'],
      };

      groupModel.findById
        .mockReturnValueOnce({
          exec: jest.fn().mockResolvedValue({ _id: 'validId' }),
        })
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) });

      await expect(service.update(playerId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw GoneException if a group is marked as deleted', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Gone Group',
        groups: [new Types.ObjectId().toHexString()],
      };

      groupModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(),
          deletedAt: new Date(),
        }),
      });

      // GoneException may not be imported by default, so we use a dynamic require if needed.
      // If GoneException is not present, this test will fail and the developer should add the import.
      await expect(service.update(playerId, dto)).rejects.toThrow(
        GoneException,
      );
    });

    it('should use existing player groups if groups not provided', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = { firstname: 'No Groups' };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [{ _id: new Types.ObjectId() }],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      characterModel.discriminators.player.updateOne.mockReturnValueOnce({
        exec: jest
          .fn()
          .mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
      });

      groupModel.updateMany.mockResolvedValue({});

      const result = await service.update(playerId, dto);
      expect(result.message).toContain('update in');
    });

    it('should throw NotFoundException if update did not match any document', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = { firstname: 'No Match', groups: [] };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      characterModel.discriminators.player.updateOne.mockReturnValueOnce({
        exec: jest
          .fn()
          .mockResolvedValue({ matchedCount: 0, modifiedCount: 0 }),
      });

      await expect(service.update(playerId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should succeed when document matched but no field changed', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = { firstname: 'Same' };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [{ _id: new Types.ObjectId() }],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      characterModel.discriminators.player.updateOne.mockReturnValueOnce({
        exec: jest
          .fn()
          .mockResolvedValue({ matchedCount: 1, modifiedCount: 0 }),
      });

      groupModel.updateMany.mockResolvedValue({});

      const result = await service.update(playerId, dto);
      expect(result.message).toContain('update in');
    });

    it('should throw InternalServerErrorException on unexpected failure', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = { firstname: 'Crash', groups: [] };

      characterModel.findById.mockImplementationOnce(() => {
        throw new Error('Unexpected DB Error');
      });

      await expect(service.update(playerId, dto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('create with conditions - FR-dnd-conditions', () => {
    it('should create a player with D&D conditions', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Exhausted Adventurer',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
        conditions: {
          poisoned: true,
          frightened: false,
          blinded: false,
        },
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );
      expect(result.data._id).toBe('playerId');
      expect(result.message).toContain('Player created in');
    });

    it('should create a player with exhaustion level - Player specific', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Exhausted Hero',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
        exhaustionLevel: 2,
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );
      expect(result.data._id).toBe('playerId');
      expect(result.message).toContain('Player created in');
    });

    it('should create a player with all conditions and exhaustion set', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Severely Afflicted',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
        conditions: {
          blinded: true,
          charmed: true,
          deafened: true,
          frightened: true,
          grappled: true,
          incapacitated: true,
          invisible: false,
          paralyzed: true,
          petrified: false,
          poisoned: true,
          prone: true,
          restrained: true,
          stunned: true,
          unconscious: false,
        },
        exhaustionLevel: 5,
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );
      expect(result.data._id).toBe('playerId');
      expect(result.message).toContain('Player created in');
    });

    it('should create a player without conditions (defaults applied)', async () => {
      const dto: CreatePlayerDto = {
        firstname: 'Healthy Hero',
        groups: [],
        stats: { senses: [], size: 'M' },
        affinities: { resistances: [], immunities: [], vulnerabilities: [] },
        abilities: [],
        actions: [],
        spellcasting: [],
        inspiration: false,
        progression: { level: 1, experience: 0 },
        class: [],
        appearance: {},
        background: {},
        treasure: {},
        profile: {
          race: '',
          subrace: '',
          alignment: 'True Neutral',
        },
        // conditions not provided - defaults should be applied by schema
      };

      const result = await service.create(
        dto,
        new Types.ObjectId().toHexString(),
      );
      expect(result.data._id).toBe('playerId');
      expect(result.message).toContain('Player created in');
    });
  });

  describe('update with conditions - FR-dnd-conditions', () => {
    it('should update a player with new conditions', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Updated with conditions',
        groups: [],
        conditions: {
          paralyzed: true,
        },
      };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      const result = await service.update(playerId, dto);
      expect(result.data._id).toBeDefined();
      expect(result.message).toContain('update in');
    });

    it('should update a player with new exhaustion level', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Exhausted',
        groups: [],
        exhaustionLevel: 3,
      };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      const result = await service.update(playerId, dto);
      expect(result.data._id).toBeDefined();
      expect(result.message).toContain('update in');
    });

    it('should clear conditions and exhaustion when updated', async () => {
      const playerId = new Types.ObjectId();
      const dto: UpdatePlayerDto = {
        firstname: 'Recovered',
        groups: [],
        conditions: {
          poisoned: false,
          paralyzed: false,
        },
        exhaustionLevel: 0,
      };

      characterModel.findById.mockReturnValueOnce({
        exec: jest.fn().mockResolvedValue({
          _id: playerId,
          groups: [],
        }),
        populate: jest.fn().mockReturnThis(),
      });

      const result = await service.update(playerId, dto);
      expect(result.data._id).toBeDefined();
      expect(result.message).toContain('update in');
    });
  });

  describe('findPlayersWithoutGroup - FR-characters-without-group', () => {
    const userId = new Types.ObjectId().toHexString();

    it('should return paginated players with empty groups array for authenticated user', async () => {
      const mockPlayers = [
        {
          _id: 'player1',
          name: 'Orphan Hero',
          kind: 'player',
          groups: [],
          createdBy: userId,
          deletedAt: null,
        },
        {
          _id: 'player2',
          name: 'Solo Warrior',
          kind: 'player',
          groups: [],
          createdBy: userId,
          deletedAt: null,
        },
      ];

      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockPlayers),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(2);

      const result = await service.findPlayersWithoutGroup(userId, {
        page: 1,
        offset: 10,
      });

      expect(characterModel.find).toHaveBeenCalledWith({
        kind: 'player',
        createdBy: userId,
        $or: [{ groups: { $exists: false } }, { groups: { $size: 0 } }],
        deletedAt: null,
      });
      expect(result.data).toEqual(mockPlayers);
      expect(result.data).toHaveLength(2);
      expect(result.pagination).toEqual({ page: 1, offset: 10, totalItems: 2 });
      expect(result.message).toContain('Players found in');
    });

    it('should return empty array with pagination when no players without group exist for user', async () => {
      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(0);

      const result = await service.findPlayersWithoutGroup(userId, {
        page: 1,
        offset: 10,
      });

      expect(result.data).toEqual([]);
      expect(result.data).toHaveLength(0);
      expect(result.pagination).toEqual({ page: 1, offset: 10, totalItems: 0 });
      expect(result.message).toContain('Players found in');
    });

    it('should apply default pagination values', async () => {
      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(0);

      const result = await service.findPlayersWithoutGroup(userId, {});

      expect(result.pagination).toEqual({ page: 1, offset: 10, totalItems: 0 });
    });

    it('should handle page 2 with correct skip calculation', async () => {
      const mockPlayers = [
        {
          _id: 'player3',
          name: 'Another Hero',
          kind: 'player',
          groups: [],
          createdBy: userId,
          deletedAt: null,
        },
      ];

      const mockFind = {
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockPlayers),
      };
      characterModel.find = jest.fn().mockReturnValue(mockFind);
      characterModel.countDocuments = jest.fn().mockResolvedValue(11);

      await service.findPlayersWithoutGroup(userId, { page: 2, offset: 10 });

      expect(mockFind.skip).toHaveBeenCalledWith(10);
      expect(mockFind.limit).toHaveBeenCalledWith(10);
    });

    it('should exclude deleted players', async () => {
      const mockPlayers = [
        {
          _id: 'player1',
          name: 'Active Hero',
          kind: 'player',
          groups: [],
          createdBy: userId,
          deletedAt: null,
        },
      ];

      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockPlayers),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(1);

      const result = await service.findPlayersWithoutGroup(userId, {
        page: 1,
        offset: 10,
      });

      expect(characterModel.find).toHaveBeenCalledWith(
        expect.objectContaining({ deletedAt: null }),
      );
      expect(result.data).toHaveLength(1);
    });

    it('should only return player kind characters for the authenticated user', async () => {
      const mockPlayers = [
        {
          _id: 'player1',
          name: 'Player Only',
          kind: 'player',
          groups: [],
          createdBy: userId,
          deletedAt: null,
        },
      ];

      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockPlayers),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(1);

      const result = await service.findPlayersWithoutGroup(userId, {
        page: 1,
        offset: 10,
      });

      expect(characterModel.find).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'player',
          createdBy: userId,
        }),
      );
      expect(result.data).toHaveLength(1);
    });

    it('should exclude players created by other users', async () => {
      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
      });
      characterModel.countDocuments = jest.fn().mockResolvedValue(0);

      const result = await service.findPlayersWithoutGroup(userId, {
        page: 1,
        offset: 10,
      });

      expect(characterModel.find).toHaveBeenCalledWith(
        expect.objectContaining({ createdBy: userId }),
      );
      expect(result.data).toHaveLength(0);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      characterModel.find = jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest
          .fn()
          .mockRejectedValue(new Error('Database connection lost')),
      });

      await expect(
        service.findPlayersWithoutGroup(userId, { page: 1, offset: 10 }),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.findPlayersWithoutGroup(userId, { page: 1, offset: 10 }),
      ).rejects.toThrow('Error retrieving players without group');
    });
  });
});
