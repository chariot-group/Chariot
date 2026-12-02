import { LaunchMemberRole, SessionStatus } from '@prisma/client';
import {
    AdminSessionDetail,
    AdminSessionEndState,
    AdminSessionMember,
    AdminSessionSummary,
} from '@/resources/analytics/analytics.types';

/**
 * Agrégation des sessions lancées pour l'admin.
 * @see FR-admin-business-kpis (Launched Sessions Drill-Down)
 */

export type DrillDownSessionRow = {
    id: string;
    code: string;
    status: SessionStatus;
    creatorUserId: string;
    creatorCampaignId: string;
    createdAt: Date;
    launchedAt: Date | null;
    expiresAt: Date | null;
    deletedAt: Date | null;
    participants: { userId: string; characterId: string | null; joinedAt: Date }[];
    launchMembers: {
        userId: string;
        role: LaunchMemberRole;
        characterId: string | null;
        wheelsDeposited: number;
        joinedAt: Date;
    }[];
};

export function resolveEndState(row: Pick<DrillDownSessionRow, 'status' | 'deletedAt' | 'expiresAt'>): AdminSessionEndState {
    if (row.status !== SessionStatus.closed) return 'ongoing';
    if (row.deletedAt && row.expiresAt && row.deletedAt.getTime() >= row.expiresAt.getTime()) return 'expired';
    return 'closedByGm';
}

export function buildSessionMembers(row: DrillDownSessionRow): AdminSessionMember[] {
    const currentByUser = new Map(row.participants.map((p) => [p.userId, p]));
    const roleOf = (userId: string): AdminSessionMember['role'] =>
        userId === row.creatorUserId ? 'gameMaster' : 'player';

    let members: AdminSessionMember[];
    if (row.launchMembers.length > 0) {
        const snapshotUsers = new Set(row.launchMembers.map((m) => m.userId));
        members = row.launchMembers.map((m) => {
            const current = currentByUser.get(m.userId);
            return {
                userId: m.userId,
                role: m.role === LaunchMemberRole.gameMaster ? 'gameMaster' : 'player',
                characterId: current ? current.characterId : m.characterId,
                launchCharacterId: m.characterId,
                wheelsDeposited: m.wheelsDeposited,
                joinedAt: m.joinedAt.toISOString(),
                present: Boolean(current),
            };
        });
        for (const p of row.participants) {
            if (snapshotUsers.has(p.userId)) continue;
            members.push({
                userId: p.userId,
                role: roleOf(p.userId),
                characterId: p.characterId,
                launchCharacterId: null,
                wheelsDeposited: 0,
                joinedAt: p.joinedAt.toISOString(),
                present: true,
            });
        }
    } else {
        members = row.participants.map((p) => ({
            userId: p.userId,
            role: roleOf(p.userId),
            characterId: p.characterId,
            launchCharacterId: null,
            wheelsDeposited: null,
            joinedAt: p.joinedAt.toISOString(),
            present: true,
        }));
    }

    return members.sort((a, b) => {
        if (a.role !== b.role) return a.role === 'gameMaster' ? -1 : 1;
        return a.joinedAt.localeCompare(b.joinedAt);
    });
}

export function toSessionSummary(row: DrillDownSessionRow, now: Date = new Date()): AdminSessionSummary {
    const launchedAt = row.launchedAt as Date;
    const endState = resolveEndState(row);
    const endedAt = endState === 'ongoing' ? null : row.deletedAt;
    const snapshotRecorded = row.launchMembers.length > 0;
    return {
        id: row.id,
        code: row.code,
        campaignId: row.creatorCampaignId,
        creatorUserId: row.creatorUserId,
        status: row.status === SessionStatus.closed ? 'closed' : 'launched',
        createdAt: row.createdAt.toISOString(),
        launchedAt: launchedAt.toISOString(),
        endedAt: endedAt ? endedAt.toISOString() : null,
        durationMs: Math.max(0, (endedAt ?? now).getTime() - launchedAt.getTime()),
        endState,
        participantCount: snapshotRecorded ? row.launchMembers.length : row.participants.length,
        totalWheels: snapshotRecorded
            ? row.launchMembers.reduce((sum, m) => sum + m.wheelsDeposited, 0)
            : null,
        snapshotRecorded,
    };
}

export function toSessionDetail(row: DrillDownSessionRow, now: Date = new Date()): AdminSessionDetail {
    return { ...toSessionSummary(row, now), members: buildSessionMembers(row) };
}
