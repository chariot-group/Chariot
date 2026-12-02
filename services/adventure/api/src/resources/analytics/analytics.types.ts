export type Period = 'daily' | 'weekly' | 'monthly';

export interface TimePoint {
  date: string;
  count: number;
}

export interface AdventureBusinessAnalytics {
  funnel: {
    acquisition: number;
    acquisitionOverTime: TimePoint[];
  };
  economy: {
    wheelsInCirculation: number;
    wheelsSold: number;
    wheelsSpent: number;
    unusedGiftUsers: number;
    spentGiftNeverBought: number;
    blockedUsers: number;
    giftToPaidRate: number;
  };
  content: {
    medianHoursToFirstPlayer: number | null;
    medianHoursToFirstCampaign: number | null;
    campaignIdsCreated: string[];
  };
}

export type AccountIdentityStatus = 'ok' | 'deleted' | 'unavailable';

/** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */
export interface AcquiredAccount {
  keycloakId: string;
  createdAt: string | null;
  lastSeenAt: string | null;
  balance: number;
  identity: AccountIdentityStatus;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
}

export interface AcquiredAccountsPage {
  data: AcquiredAccount[];
  /** Listed accounts (deleted ones excluded unless includeDeleted) */
  total: number;
  /** Period accounts deleted in Keycloak; null when Keycloak could not be read */
  deletedCount: number | null;
  includeDeleted: boolean;
}

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
export type LookupStatus = 'ok' | 'deleted' | 'unavailable';

export interface AdminLookupResult {
  users: Record<string, { status: LookupStatus; username: string | null }>;
  characters: Record<
    string,
    { status: Exclude<LookupStatus, 'unavailable'>; name: string | null }
  >;
  campaigns: Record<
    string,
    { status: Exclude<LookupStatus, 'unavailable'>; label: string | null }
  >;
}
