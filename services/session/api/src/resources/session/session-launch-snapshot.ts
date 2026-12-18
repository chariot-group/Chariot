import { LaunchMemberRole } from '@prisma/client';

type SnapshotParticipant = {
    userId: string;
    characterId: string | null;
    joinedAt: Date;
};

export type LaunchMemberInput = {
    userId: string;
    role: LaunchMemberRole;
    characterId: string | null;
    wheelsDeposited: number;
    joinedAt: Date;
};

/**
 * Photo immuable du groupe au lancement : rôle, personnage et wheels déposées par membre.
 * @see FR-admin-business-kpis (Launched Sessions Drill-Down)
 */
export function buildLaunchMembers(
    participants: SnapshotParticipant[],
    creatorUserId: string,
    tokensByUser: Record<string, number>,
): LaunchMemberInput[] {
    return participants.map((participant) => ({
        userId: participant.userId,
        role: participant.userId === creatorUserId ? LaunchMemberRole.gameMaster : LaunchMemberRole.player,
        characterId: participant.characterId ?? null,
        wheelsDeposited: Math.max(0, Math.floor(Number(tokensByUser[participant.userId]) || 0)),
        joinedAt: participant.joinedAt,
    }));
}
