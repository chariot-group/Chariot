import { LaunchMemberRole } from '@prisma/client';
import { buildLaunchMembers } from '@/resources/session/session-launch-snapshot';

describe('FR-admin-business-kpis — buildLaunchMembers', () => {
    const joinedAt = new Date('2026-11-10T17:50:00.000Z');

    it('nominal: assigns GM role to the creator and copies character and wheels', () => {
        const members = buildLaunchMembers(
            [
                { userId: 'gm', characterId: null, joinedAt },
                { userId: 'p1', characterId: 'char-1', joinedAt },
            ],
            'gm',
            { gm: 1, p1: 1 },
        );
        expect(members).toEqual([
            { userId: 'gm', role: LaunchMemberRole.gameMaster, characterId: null, wheelsDeposited: 1, joinedAt },
            { userId: 'p1', role: LaunchMemberRole.player, characterId: 'char-1', wheelsDeposited: 1, joinedAt },
        ]);
    });

    it('edge: missing or invalid deposits are stored as 0', () => {
        const members = buildLaunchMembers(
            [
                { userId: 'a', characterId: null, joinedAt },
                { userId: 'b', characterId: null, joinedAt },
            ],
            'a',
            { b: -2 },
        );
        expect(members.map((m) => m.wheelsDeposited)).toEqual([0, 0]);
    });
});
