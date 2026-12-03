/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */

export const SESSIONS_PAGE_SIZE = 25;
/** Max IDs per list in one Adventure lookup call (server cap). */
export const LOOKUP_BATCH_SIZE = 1000;

export type SessionEndState = "ongoing" | "closedByGm" | "expired";
export type LookupStatus = "ok" | "deleted" | "unavailable";

export type LaunchedSessionSummary = {
  id: string;
  code: string;
  campaignId: string;
  creatorUserId: string;
  status: "launched" | "closed";
  createdAt: string;
  launchedAt: string;
  endedAt: string | null;
  durationMs: number;
  endState: SessionEndState;
  participantCount: number;
  /** null when the session was launched before deposits were recorded */
  totalWheels: number | null;
  snapshotRecorded: boolean;
};

export type LaunchedSessionMember = {
  userId: string;
  role: "gameMaster" | "player";
  characterId: string | null;
  launchCharacterId: string | null;
  wheelsDeposited: number | null;
  joinedAt: string;
  present: boolean;
};

export type LaunchedSessionDetail = LaunchedSessionSummary & { members: LaunchedSessionMember[] };

export type AdminLookup = {
  users: Record<string, { status: LookupStatus; username: string | null }>;
  characters: Record<string, { status: "ok" | "deleted"; name: string | null }>;
  campaigns: Record<string, { status: "ok" | "deleted"; label: string | null }>;
};

export const EMPTY_LOOKUP: AdminLookup = { users: {}, characters: {}, campaigns: {} };

export const END_STATE_LABELS: Record<SessionEndState, string> = {
  ongoing: "En cours",
  closedByGm: "Fermée par le MJ",
  expired: "Expirée (8 h)",
};

export const ROLE_LABELS: Record<LaunchedSessionMember["role"], string> = {
  gameMaster: "MJ",
  player: "Joueur",
};

/** « 3 h 05 », « 45 min », « 0 min ». */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${String(minutes).padStart(2, "0")}`;
}

/** Pseudo shown for a user ID; never an empty string. */
export function userLabel(lookup: AdminLookup | null, userId: string): string {
  const entry = lookup?.users[userId];
  if (!entry) return userId;
  if (entry.status === "deleted") return "Compte supprimé";
  if (entry.status === "unavailable" || !entry.username) return userId;
  return entry.username;
}

export function characterLabel(lookup: AdminLookup | null, characterId: string | null): string {
  if (!characterId) return "—";
  const entry = lookup?.characters[characterId];
  if (!entry) return characterId;
  if (entry.status === "deleted") return "Personnage supprimé";
  return entry.name ?? characterId;
}

export function campaignLabel(lookup: AdminLookup | null, campaignId: string): string {
  const entry = lookup?.campaigns[campaignId];
  if (!entry) return campaignId;
  if (entry.status === "deleted") return entry.label ? `${entry.label} (supprimée)` : "Campagne supprimée";
  return entry.label ?? campaignId;
}

/** Admin sessions list filtered on one account (all time). */
export function userSessionsHref(keycloakId: string): string {
  return `/business/sessions?userId=${encodeURIComponent(keycloakId)}`;
}

export function sessionDetailHref(id: string, userId?: string | null): string {
  const base = `/business/sessions/${encodeURIComponent(id)}`;
  return userId ? `${base}?userId=${encodeURIComponent(userId)}` : base;
}

/** IDs to resolve through the Adventure lookup for a list or a detail. */
export function collectLookupIds(
  sessions: Array<Pick<LaunchedSessionSummary, "creatorUserId" | "campaignId"> & { members?: LaunchedSessionMember[] }>,
  extraUserIds: string[] = [],
): { userIds: string[]; characterIds: string[]; campaignIds: string[] } {
  const userIds = new Set(extraUserIds);
  const characterIds = new Set<string>();
  const campaignIds = new Set<string>();
  for (const session of sessions) {
    userIds.add(session.creatorUserId);
    campaignIds.add(session.campaignId);
    for (const member of session.members ?? []) {
      userIds.add(member.userId);
      if (member.characterId) characterIds.add(member.characterId);
      if (member.launchCharacterId) characterIds.add(member.launchCharacterId);
    }
  }
  return { userIds: [...userIds], characterIds: [...characterIds], campaignIds: [...campaignIds] };
}

export type SessionSortKey = "launchedAt" | "durationMs" | "participantCount";
export type SessionSort = { key: SessionSortKey; dir: "asc" | "desc" };
export const DEFAULT_SESSION_SORT: SessionSort = { key: "launchedAt", dir: "desc" };

function sessionSortValue(row: LaunchedSessionSummary, key: SessionSortKey): number {
  if (key === "launchedAt") return new Date(row.launchedAt).getTime() || 0;
  return row[key];
}

/** Whole-list sort; ties keep the most recent launch first. */
export function sortSessions(rows: LaunchedSessionSummary[], sort: SessionSort): LaunchedSessionSummary[] {
  const launched = (row: LaunchedSessionSummary) => sessionSortValue(row, "launchedAt");
  return [...rows].sort((a, b) => {
    const va = sessionSortValue(a, sort.key);
    const vb = sessionSortValue(b, sort.key);
    if (va !== vb) return sort.dir === "asc" ? va - vb : vb - va;
    return launched(b) - launched(a);
  });
}

export function nextSessionSort(current: SessionSort, key: SessionSortKey): SessionSort {
  if (current.key !== key) return { key, dir: "desc" };
  return { key, dir: current.dir === "desc" ? "asc" : "desc" };
}
