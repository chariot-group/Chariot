jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

import { InternalServerErrorException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AnalyticsService } from '@/resources/analytics/analytics.service';
import { AdminLookupDto } from '@/resources/analytics/admin-lookup.dto';

function leanExec<T>(value: T) {
  return { lean: () => ({ exec: jest.fn().mockResolvedValue(value) }) };
}

const CHAR_A = '507f1f77bcf86cd799439011';
const CHAR_B = '507f1f77bcf86cd799439012';
const CAMP = '507f1f77bcf86cd799439013';
const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';

describe('FR-admin-business-kpis — Adventure AnalyticsService.lookup', () => {
  const characterModel = { find: jest.fn() };
  const campaignModel = { find: jest.fn() };
  const keycloakService = { listRealmUsers: jest.fn() };
  const service = new AnalyticsService(
    {} as never,
    campaignModel as never,
    characterModel as never,
    keycloakService as never,
  );

  beforeEach(() => jest.resetAllMocks());

  it('nominal: resolves pseudos, character names and campaign labels', async () => {
    keycloakService.listRealmUsers.mockResolvedValue(
      new Map([[U1, { id: U1, username: 'aragorn' }]]),
    );
    characterModel.find.mockReturnValue(
      leanExec([{ _id: CHAR_A, firstname: 'Elda', lastname: 'Vorn' }]),
    );
    campaignModel.find.mockReturnValue(
      leanExec([{ _id: CAMP, label: 'Les Brumes' }]),
    );

    const result = await service.lookup({
      userIds: [U1, U2],
      characterIds: [CHAR_A, CHAR_B],
      campaignIds: [CAMP],
    });

    expect(result.users[U1]).toEqual({ status: 'ok', username: 'aragorn' });
    expect(result.users[U2]).toEqual({ status: 'deleted', username: null });
    expect(result.characters[CHAR_A]).toEqual({
      status: 'ok',
      name: 'Elda Vorn',
    });
    expect(result.characters[CHAR_B]).toEqual({
      status: 'deleted',
      name: null,
    });
    expect(result.campaigns[CAMP]).toEqual({
      status: 'ok',
      label: 'Les Brumes',
    });
  });

  it('edge: Keycloak failure marks users unavailable; empty lists skip the queries', async () => {
    keycloakService.listRealmUsers.mockRejectedValue(new Error('kc down'));

    const result = await service.lookup({ userIds: [U1] });

    expect(result.users[U1]).toEqual({ status: 'unavailable', username: null });
    expect(characterModel.find).not.toHaveBeenCalled();
    expect(campaignModel.find).not.toHaveBeenCalled();
  });

  it('edge: soft-deleted character keeps its name but is flagged deleted', async () => {
    characterModel.find.mockReturnValue(
      leanExec([{ _id: CHAR_A, surname: 'Le Gris', deletedAt: new Date() }]),
    );
    const result = await service.lookup({ characterIds: [CHAR_A] });
    expect(result.characters[CHAR_A]).toEqual({
      status: 'deleted',
      name: 'Le Gris',
    });
  });

  it('failure: Mongo errors are wrapped', async () => {
    characterModel.find.mockReturnValue({
      lean: () => ({ exec: jest.fn().mockRejectedValue(new Error('db down')) }),
    });
    await expect(
      service.lookup({ characterIds: [CHAR_A] }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});

describe('FR-admin-business-kpis — AdminLookupDto', () => {
  it('accepts valid IDs', async () => {
    const dto = plainToInstance(AdminLookupDto, {
      userIds: [U1],
      characterIds: [CHAR_A],
    });
    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects more than 1000 IDs or invalid ones', async () => {
    const tooMany = plainToInstance(AdminLookupDto, {
      userIds: Array.from({ length: 1001 }, () => U1),
    });
    const invalid = plainToInstance(AdminLookupDto, { characterIds: ['nope'] });
    expect(await validate(tooMany)).not.toHaveLength(0);
    expect(await validate(invalid)).not.toHaveLength(0);
  });
});
