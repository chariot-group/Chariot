import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { LaunchMemberRole, SessionStatus } from '@prisma/client';
import { AnalyticsService } from '@/resources/analytics/analytics.service';
import {
    DrillDownSessionRow,
    buildSessionMembers,
    resolveEndState,
    toSessionSummary,
} from '@/resources/analytics/session-drilldown';

const launchedAt = new Date('2026-11-10T18:00:00.000Z');
const expiresAt = new Date('2026-11-11T02:00:00.000Z');

function row(overrides: Partial<DrillDownSessionRow> = {}): DrillDownSessionRow {
    return {
        id: 's1',
        code: 'AB3X7K',
        status: SessionStatus.closed,
        creatorUserId: 'gm',
        creatorCampaignId: 'camp',
        createdAt: new Date('2026-11-10T17:50:00.000Z'),
        launchedAt,
        expiresAt,
        deletedAt: new Date('2026-11-10T21:30:00.000Z'),
        participants: [
            { userId: 'gm', characterId: null, joinedAt: new Date('2026-11-10T17:50:00.000Z') },
            { userId: 'p1', characterId: 'char-b', joinedAt: new Date('2026-11-10T17:55:00.000Z') },
        ],
        launchMembers: [
            { userId: 'p2', role: LaunchMemberRole.player, characterId: 'char-c', wheelsDeposited: 0, joinedAt: new Date('2026-11-10T17:56:00.000Z') },
            { userId: 'gm', role: LaunchMemberRole.gameMaster, characterId: null, wheelsDeposited: 2, joinedAt: new Date('2026-11-10T17:50:00.000Z') },
            { userId: 'p1', role: LaunchMemberRole.player, characterId: 'char-a', wheelsDeposited: 1, joinedAt: new Date('2026-11-10T17:55:00.000Z') },
        ],
        ...overrides,
    };
}

describe('FR-admin-business-kpis — Launched Sessions Drill-Down helpers', () => {
    it('nominal: summary from the launch snapshot (duration, wheels, members count, GM close)', () => {
        const summary = toSessionSummary(row());
        expect(summary.durationMs).toBe(3.5 * 60 * 60 * 1000);
        expect(summary.endState).toBe('closedByGm');
        expect(summary.endedAt).toBe('2026-11-10T21:30:00.000Z');
        expect(summary.participantCount).toBe(3);
        expect(summary.totalWheels).toBe(3);
        expect(summary.snapshotRecorded).toBe(true);
    });

    it('nominal: members are GM first, keep wheels, and show the character change', () => {
        const members = buildSessionMembers(row());
        expect(members.map((m) => m.userId)).toEqual(['gm', 'p1', 'p2']);
        expect(members[0]).toMatchObject({ role: 'gameMaster', wheelsDeposited: 2, present: true });
        expect(members[1]).toMatchObject({ characterId: 'char-b', launchCharacterId: 'char-a', present: true });
    });

    it('edge: a member who left after launch stays listed as left with the launch character', () => {
        const left = buildSessionMembers(row()).find((m) => m.userId === 'p2');
        expect(left).toMatchObject({ present: false, characterId: 'char-c', wheelsDeposited: 0 });
    });

    it('edge: pre-snapshot session falls back to current rows with unknown wheels', () => {
        const legacy = row({ launchMembers: [] });
        const summary = toSessionSummary(legacy);
        expect(summary.totalWheels).toBeNull();
        expect(summary.snapshotRecorded).toBe(false);
        expect(summary.participantCount).toBe(2);
        expect(buildSessionMembers(legacy).every((m) => m.wheelsDeposited === null && m.present)).toBe(true);
    });

    it('edge: expired session reports the 8h end state; ongoing uses now', () => {
        expect(resolveEndState(row({ deletedAt: new Date('2026-11-11T02:00:05.000Z') }))).toBe('expired');
        const ongoing = toSessionSummary(
            row({ status: SessionStatus.launched, deletedAt: null }),
            new Date('2026-11-10T19:00:00.000Z'),
        );
        expect(ongoing.endState).toBe('ongoing');
        expect(ongoing.endedAt).toBeNull();
        expect(ongoing.durationMs).toBe(60 * 60 * 1000);
    });
});

describe('FR-admin-business-kpis — AnalyticsService launched sessions', () => {
    const findMany = jest.fn();
    const findUnique = jest.fn();
    const service = new AnalyticsService({ session: { findMany, findUnique } } as never);

    beforeEach(() => {
        findMany.mockReset();
        findUnique.mockReset();
    });

    it('nominal: lists period sessions launched, newest first', async () => {
        findMany.mockResolvedValue([row()]);
        const from = new Date('2026-11-01T00:00:00.000Z');
        const to = new Date('2026-11-30T23:59:59.999Z');

        const result = await service.listLaunchedSessions({ from, to });

        expect(result.sessions).toHaveLength(1);
        const args = findMany.mock.calls[0][0];
        expect(args.where.launchedAt).toEqual({ gte: from, lte: to });
        expect(args.where.status).toEqual({ in: [SessionStatus.launched, SessionStatus.closed] });
        expect(args.orderBy).toEqual({ launchedAt: 'desc' });
    });

    it('edge: userId filter ignores the period and matches GM, participant or snapshot member', async () => {
        findMany.mockResolvedValue([]);

        await service.listLaunchedSessions({ from: new Date(), userId: 'u1' });

        const where = findMany.mock.calls[0][0].where;
        expect(where.launchedAt).toEqual({ not: null });
        expect(where.OR).toEqual([
            { creatorUserId: 'u1' },
            { participants: { some: { userId: 'u1' } } },
            { launchMembers: { some: { userId: 'u1' } } },
        ]);
    });

    it('failure: unknown or never-launched session returns 404', async () => {
        findUnique.mockResolvedValueOnce(null);
        await expect(service.getLaunchedSession('x')).rejects.toBeInstanceOf(NotFoundException);
        findUnique.mockResolvedValueOnce(row({ status: SessionStatus.activated, launchedAt: null }));
        await expect(service.getLaunchedSession('x')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('failure: repository errors are wrapped', async () => {
        findMany.mockRejectedValue(new Error('db down'));
        await expect(service.listLaunchedSessions({})).rejects.toBeInstanceOf(InternalServerErrorException);
    });
});
