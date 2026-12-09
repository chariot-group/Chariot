import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Error as MongooseError, Types } from 'mongoose';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { GuestCharacter } from '@/resources/character/player/guest/schemas/guest-character.schema';
import {
  GUEST_SHEET_MAX_BYTES,
  GuestCharacterService,
} from '@/resources/character/player/guest/guest-character.service';
import {
  createGuestToken,
  hashGuestToken,
  isGuestTokenFormat,
} from '@/resources/character/player/guest/guest-token';
import { PlayerService } from '@/resources/character/player/player.service';
import { RulesetReferenceService } from '@/resources/ruleset/reference/ruleset-reference.service';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';

const chain = (value: unknown) => ({
  select: jest.fn().mockReturnThis(),
  lean: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue(value),
});

const RULESET_ID = new Types.ObjectId();
const dto = {
  firstname: 'Brannok',
  lastname: 'Pied-de-Fer',
  groups: ['507f1f77bcf86cd799439011'],
  avatar: 'should-not-stay',
  progression: { level: 3, experience: 900 },
  builderAnswers: { race: 'dwarf', class: 'fighter' },
  builderLevel: 3,
} as unknown as CreatePlayerDto;

describe('FR-character-builder-guest — GuestCharacterService', () => {
  let guestModel: any;
  let characterModel: any;
  let playerService: { create: jest.Mock };
  let service: GuestCharacterService;
  let validate: jest.Mock;
  let stored: Record<string, unknown> | null;
  const token = createGuestToken();

  beforeEach(async () => {
    validate = jest.fn().mockResolvedValue(undefined);
    class PlayerDocument {
      constructor(private readonly data: Record<string, unknown>) {}
      validate = validate;
      toObject() {
        return {
          ...this.data,
          _id: new Types.ObjectId(),
          kind: 'player',
          stats: { armorClass: 10 },
        };
      }
    }
    stored = {
      _id: new Types.ObjectId(),
      tokenHash: hashGuestToken(token),
      sheet: { firstname: 'Brannok' },
      rulesetId: RULESET_ID,
      builderAnswers: { race: 'dwarf' },
      builderLevel: 3,
      characterId: null,
      savingBy: null,
    };
    guestModel = {
      create: jest.fn().mockImplementation((doc) => ({
        _id: new Types.ObjectId(),
        toObject: () => doc,
      })),
      findOne: jest.fn().mockImplementation(() => chain(stored)),
      findOneAndUpdate: jest
        .fn()
        .mockImplementation((_filter, update) =>
          chain(
            stored && !stored.characterId && !stored.savingBy
              ? { ...stored, ...update.$set }
              : null,
          ),
        ),
      updateOne: jest.fn().mockReturnValue({ exec: jest.fn() }),
    };
    characterModel = {
      discriminators: { player: PlayerDocument },
      findById: jest.fn().mockImplementation(() => chain(null)),
    };
    playerService = {
      create: jest.fn().mockResolvedValue({
        message: 'ok',
        data: { _id: new Types.ObjectId(), firstname: 'Brannok' },
      }),
    };
    const module = await Test.createTestingModule({
      providers: [
        GuestCharacterService,
        { provide: getModelToken(GuestCharacter.name), useValue: guestModel },
        { provide: getModelToken(Character.name), useValue: characterModel },
        {
          provide: RulesetReferenceService,
          useValue: { idForCreate: jest.fn().mockResolvedValue(RULESET_ID) },
        },
        { provide: PlayerService, useValue: playerService },
      ],
    }).compile();
    service = module.get(GuestCharacterService);
  });

  describe('token', () => {
    it('is 256 random URL-safe bits, only its hash is stored', () => {
      const other = createGuestToken();
      expect(isGuestTokenFormat(token)).toBe(true);
      expect(other).not.toBe(token);
      expect(hashGuestToken(token)).toMatch(/^[a-f0-9]{64}$/);
      expect(isGuestTokenFormat('../etc')).toBe(false);
      expect(isGuestTokenFormat(undefined)).toBe(false);
    });
  });

  describe('create', () => {
    it('nominal: stores the normalized sheet without owner, group nor photo and returns the token once', async () => {
      const result = await service.create(dto);
      const created = guestModel.create.mock.calls[0][0];
      expect(created.tokenHash).toBe(hashGuestToken(result.data.token));
      expect(created).not.toHaveProperty('token');
      expect(created.sheet).toMatchObject({
        firstname: 'Brannok',
        stats: { armorClass: 10 },
      });
      for (const key of ['_id', 'createdBy', 'groups', 'avatar', 'kind']) {
        expect(created.sheet).not.toHaveProperty(key);
      }
      expect(created.rulesetId).toEqual(RULESET_ID);
      expect(created.builderAnswers).toEqual(dto.builderAnswers);
      expect(result.data).toMatchObject({ status: 'unsaved', builderLevel: 3 });
    });

    it('failure: an invalid sheet is refused and nothing is stored', async () => {
      validate.mockRejectedValue(new MongooseError.ValidationError());
      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
      expect(guestModel.create).not.toHaveBeenCalled();
    });

    it('failure: an oversized sheet is refused and nothing is stored', async () => {
      const huge = {
        ...dto,
        appearance: { notes: 'x'.repeat(GUEST_SHEET_MAX_BYTES) },
      } as unknown as CreatePlayerDto;
      await expect(service.create(huge)).rejects.toThrow(
        PayloadTooLargeException,
      );
      expect(guestModel.create).not.toHaveBeenCalled();
    });
  });

  describe('findByToken', () => {
    it('nominal: returns the unsaved sheet', async () => {
      const result = await service.findByToken(token);
      expect(result.data).toMatchObject({
        status: 'unsaved',
        sheet: { firstname: 'Brannok' },
        rulesetId: String(RULESET_ID),
      });
    });

    it('edge: a saved guest sheet points to its character', async () => {
      const characterId = new Types.ObjectId();
      stored = { ...stored, characterId };
      characterModel.findById.mockImplementation(() =>
        chain({ _id: characterId, deletedAt: null }),
      );
      const result = await service.findByToken(token);
      expect(result.data).toEqual({
        status: 'saved',
        characterId: String(characterId),
      });
    });

    it('edge: the character was deleted since', async () => {
      stored = { ...stored, characterId: new Types.ObjectId() };
      characterModel.findById.mockImplementation(() =>
        chain({ deletedAt: new Date() }),
      );
      expect((await service.findByToken(token)).data).toEqual({
        status: 'deleted',
      });
    });

    it('failure: an unknown or malformed token gets the same not found', async () => {
      stored = null;
      await expect(service.findByToken(createGuestToken())).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findByToken('nope')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findByToken(undefined)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('nominal: replaces the sheet of an unsaved guest sheet', async () => {
      const result = await service.update(token, dto);
      const [filter, update] = guestModel.findOneAndUpdate.mock.calls[0];
      expect(filter).toEqual({
        tokenHash: hashGuestToken(token),
        characterId: null,
        savingBy: null,
      });
      expect(update.$set.sheet.firstname).toBe('Brannok');
      expect(result.data.status).toBe('unsaved');
    });

    it('guard: a guest sheet saved to an account can no longer be changed', async () => {
      stored = { ...stored, characterId: new Types.ObjectId() };
      await expect(service.update(token, dto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('failure: unknown token', async () => {
      stored = null;
      await expect(service.update(token, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('saveToAccount', () => {
    it('nominal: creates the Player for the account with ruleset and answers, then links it', async () => {
      const result = await service.saveToAccount(
        token,
        { firstname: 'Brannok' } as CreatePlayerDto,
        'user-1',
      );
      expect(playerService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstname: 'Brannok',
          groups: [],
          rulesetId: String(RULESET_ID),
          builderAnswers: { race: 'dwarf' },
          builderLevel: 3,
        }),
        'user-1',
      );
      expect(guestModel.updateOne).toHaveBeenCalledWith(
        { tokenHash: hashGuestToken(token), savingBy: 'user-1' },
        {
          $set: {
            characterId: result.data._id,
            savedAt: expect.any(Date),
          },
        },
      );
    });

    it('race: a second save of the same guest sheet is refused and creates nothing', async () => {
      stored = { ...stored, savingBy: 'user-1' };
      await expect(service.saveToAccount(token, dto, 'user-2')).rejects.toThrow(
        ConflictException,
      );
      expect(playerService.create).not.toHaveBeenCalled();
    });

    it('failure: a failed creation releases the guard, the guest sheet stays unsaved', async () => {
      playerService.create.mockRejectedValue(new BadRequestException());
      await expect(service.saveToAccount(token, dto, 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(guestModel.updateOne).toHaveBeenCalledWith(
        {
          tokenHash: hashGuestToken(token),
          savingBy: 'user-1',
          characterId: null,
        },
        { $set: { savingBy: null } },
      );
    });
  });
});
