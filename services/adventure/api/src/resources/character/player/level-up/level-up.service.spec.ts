import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Character } from '@/resources/character/core/schemas/character.schema';
import { LevelUpDraft } from '@/resources/character/player/level-up/schemas/level-up-draft.schema';
import {
  answersSourceOf,
  LevelUpService,
  levelUpUnavailableReason,
} from '@/resources/character/player/level-up/level-up.service';

const OWNER = 'owner-1';
const chain = (value: unknown) => ({
  select: jest.fn().mockReturnThis(),
  lean: jest.fn().mockReturnThis(),
  populate: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue(value),
});

describe('FR-character-level-up-draft — LevelUpService', () => {
  const id = new Types.ObjectId();
  let player: Record<string, unknown>;
  let draft: Record<string, unknown> | null;
  let characterModel: any;
  let draftModel: any;
  let service: LevelUpService;
  let updateOne: jest.Mock;

  beforeEach(async () => {
    player = {
      _id: id,
      kind: 'player',
      createdBy: OWNER,
      deletedAt: null,
      builderAnswers: { class: 'fighter', classLevels: 4 },
      builderLevel: 4,
      progression: { level: 4 },
    };
    draft = {
      baseLevel: 4,
      answers: { hitPoints: { 5: 6 } },
      updatedAt: new Date(),
    };
    updateOne = jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue({ matchedCount: 1 }),
    });
    characterModel = {
      findById: jest.fn().mockImplementation(() => chain(player)),
      discriminators: { player: { updateOne } },
    };
    draftModel = {
      findOne: jest.fn().mockImplementation(() => chain(draft)),
      findOneAndUpdate: jest
        .fn()
        .mockImplementation((_filter, update) =>
          chain({ ...update, updatedAt: new Date() }),
        ),
      deleteOne: jest.fn().mockReturnValue({ exec: jest.fn() }),
    };
    const module = await Test.createTestingModule({
      providers: [
        LevelUpService,
        { provide: getModelToken(Character.name), useValue: characterModel },
        { provide: getModelToken(LevelUpDraft.name), useValue: draftModel },
      ],
    }).compile();
    service = module.get(LevelUpService);
  });

  describe('answersSourceOf / levelUpUnavailableReason', () => {
    it('replays stored answers that cover the current level', () => {
      expect(answersSourceOf(player)).toBe('stored');
      expect(levelUpUnavailableReason(player)).toBeNull();
    });
    it('rebuilds from the sheet for a character created without the builder', () => {
      expect(answersSourceOf({ ...player, builderAnswers: null })).toBe(
        'sheet',
      );
    });
    it('rebuilds from the sheet when the level was edited by hand', () => {
      expect(answersSourceOf({ ...player, progression: { level: 6 } })).toBe(
        'sheet',
      );
      expect(
        levelUpUnavailableReason({ progression: { level: 6 } }),
      ).toBeNull();
    });
    it('reports the maximum level', () => {
      expect(levelUpUnavailableReason({ progression: { level: 20 } })).toBe(
        'max-level',
      );
    });
  });

  it('nominal: returns the stored answers and a fresh draft to the owner', async () => {
    const { data } = await service.getStatus(id, OWNER);
    expect(data.builderAnswers).toEqual(player.builderAnswers);
    expect(data.unavailableReason).toBeNull();
    expect(data.draft).toMatchObject({ baseLevel: 4, stale: false });
  });

  it('guard: refuses anyone but the owner (GM included)', async () => {
    await expect(service.getStatus(id, 'gm-1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('guard: refuses an NPC', async () => {
    player.kind = 'npc';
    await expect(service.getStatus(id, OWNER)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('saves the draft for the next level', async () => {
    const { data } = await service.saveDraft(id, OWNER, {
      baseLevel: 4,
      answers: { hitPoints: { 5: 7 } },
    });
    expect(draftModel.findOneAndUpdate).toHaveBeenCalledWith(
      { characterId: id },
      expect.objectContaining({ baseLevel: 4, createdBy: OWNER }),
      expect.objectContaining({ upsert: true }),
    );
    expect(data.stale).toBe(false);
  });

  it('nominal (without stored answers): keeps the base answers rebuilt from the sheet', async () => {
    player.builderAnswers = null;
    player.builderLevel = null;
    const { data } = await service.saveDraft(id, OWNER, {
      baseLevel: 4,
      answers: { hitPoints: { 5: 7 } },
      baseAnswers: { race: 'hill-dwarf' },
    });
    expect(draftModel.findOneAndUpdate).toHaveBeenCalledWith(
      { characterId: id },
      expect.objectContaining({ baseAnswers: { race: 'hill-dwarf' } }),
      expect.anything(),
    );
    expect(data.baseAnswers).toEqual({ race: 'hill-dwarf' });
    const status = await service.getStatus(id, OWNER);
    expect(status.data).toMatchObject({
      answersSource: 'sheet',
      builderAnswers: null,
    });
  });

  it('edge: a legacy sheet without game system nor ruleset resolves with the default game system', async () => {
    player.builderAnswers = null;
    player.builderLevel = null;
    delete player.gameSystem;
    delete player.rulesetId;
    const { data } = await service.getStatus(id, OWNER);
    expect(data).toMatchObject({
      rulesetId: null,
      gameSystem: 'DND_5E',
      answersSource: 'sheet',
    });
  });

  it('failure: a draft without stored answers needs the rebuilt base answers', async () => {
    player.builderAnswers = null;
    await expect(
      service.saveDraft(id, OWNER, { baseLevel: 4, answers: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('failure: a draft must start from the global level', async () => {
    await expect(
      service.saveDraft(id, OWNER, { baseLevel: 3, answers: {} }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('edge: a draft is stale once the level was changed by hand', async () => {
    player.progression = { level: 5 };
    const { data } = await service.getStatus(id, OWNER);
    expect(data.draft?.stale).toBe(true);
    await expect(
      service.apply(id, OWNER, {
        baseLevel: 4,
        builderAnswers: {},
        sheet: {},
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('nominal: applies the gains, the answers and the level in one guarded update, then drops the draft', async () => {
    await service.apply(id, OWNER, {
      baseLevel: 4,
      builderAnswers: { class: 'fighter', hitPoints: { 5: 6 } },
      sheet: {
        stats: { maxHitPoints: 44 } as never,
        progression: { level: 99, experience: 0 } as never,
        groups: ['x'],
      },
    });
    expect(updateOne).toHaveBeenCalledWith(
      { _id: id, 'progression.level': 4, deletedAt: null },
      {
        stats: { maxHitPoints: 44 },
        'progression.level': 5,
        builderAnswers: { class: 'fighter', hitPoints: { 5: 6 } },
        builderLevel: 5,
      },
    );
    expect(draftModel.deleteOne).toHaveBeenCalledWith({ characterId: id });
  });

  it('race: a concurrent change matches nothing and keeps the draft', async () => {
    updateOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ matchedCount: 0 }),
    });
    await expect(
      service.apply(id, OWNER, { baseLevel: 4, builderAnswers: {}, sheet: {} }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(draftModel.deleteOne).not.toHaveBeenCalled();
  });

  it('failure: applying without a draft', async () => {
    draft = null;
    await expect(
      service.apply(id, OWNER, { baseLevel: 4, builderAnswers: {}, sheet: {} }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
