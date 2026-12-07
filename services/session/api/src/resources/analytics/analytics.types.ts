export type Period = 'daily' | 'weekly' | 'monthly';

export interface TimePoint {
    date: string;
    count: number;
}

export interface UserTimestamp {
    userId: string;
    at: string;
}

export interface GmTableCount {
    userId: string;
    count: number;
}

export interface SessionBusinessAnalytics {
    funnel: {
        activation: number;
        retention: number;
        gmActivated: number;
        playerActivated: number;
        activationOverTime: TimePoint[];
        retentionOverTime: TimePoint[];
    };
    lobby: {
        created: number;
        launched: number;
        abandoned: number;
        openLobbies: number;
        conversionRate: number;
        medianMinutesToLaunch: number | null;
        avgParticipantsAtLaunch: number;
        soloGmLaunchRate: number;
        earlyCloseRate: number;
        repeatGmCount: number;
        repeatPlayerCount: number;
    };
    live: {
        launchedOpen: number;
        connectedParticipants: number;
    };
    launchedCampaignIds: string[];
    gmTableCounts: GmTableCount[];
    firstLaunchByUser: UserTimestamp[];
}

/** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */
export interface SessionUserActivity {
    userId: string;
    launchedTables: number;
}

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
export type AdminSessionEndState = 'ongoing' | 'closedByGm' | 'expired';

export interface AdminSessionMember {
    userId: string;
    role: 'gameMaster' | 'player';
    /** Personnage actuel (si toujours présent) sinon celui du lancement. */
    characterId: string | null;
    /** Personnage au lancement (`null` sans photo de lancement). */
    launchCharacterId: string | null;
    /** `null` quand la session a été lancée avant l'enregistrement des dépôts. */
    wheelsDeposited: number | null;
    joinedAt: string;
    /** `false` = parti en cours de session. */
    present: boolean;
}

export interface AdminSessionSummary {
    id: string;
    code: string;
    campaignId: string;
    creatorUserId: string;
    status: 'launched' | 'closed';
    createdAt: string;
    launchedAt: string;
    endedAt: string | null;
    durationMs: number;
    endState: AdminSessionEndState;
    participantCount: number;
    totalWheels: number | null;
    snapshotRecorded: boolean;
}

export interface AdminSessionDetail extends AdminSessionSummary {
    members: AdminSessionMember[];
}
