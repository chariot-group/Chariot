import { getAdventureApiClient, getPaymentApiClient, getSessionApiClient } from "@/services/ApiService";
import type {
  AdventureBusinessAnalytics,
  PaymentBusinessAnalytics,
  Period,
  SessionBusinessAnalytics,
} from "@/lib/businessKpis.types";
import {
  ACTIVITY_BATCH_SIZE,
  chunk,
  mergeAccountsActivity,
  type AccountsActivityDomain,
  type AcquiredAccountRow,
  type AcquiredAccountsPage,
  type PaymentUserActivity,
  type SessionUserActivity,
} from "@/lib/acquiredAccounts";
import {
  LOOKUP_BATCH_SIZE,
  collectLookupIds,
  type AdminLookup,
  type LaunchedSessionDetail,
  type LaunchedSessionSummary,
} from "@/lib/launchedSessions";

type Range = { period: Period; from: string; to: string };

function params(range: Range) {
  return { params: range };
}

export async function fetchAdventureBusiness(range: Range): Promise<AdventureBusinessAnalytics> {
  const res = await getAdventureApiClient().get<AdventureBusinessAnalytics>("/analytics/business", params(range));
  return res.data;
}

export async function fetchSessionBusiness(range: Range): Promise<SessionBusinessAnalytics> {
  const res = await getSessionApiClient().get<SessionBusinessAnalytics>("/analytics/business", params(range));
  return res.data;
}

export async function fetchPaymentBusiness(range: Range): Promise<PaymentBusinessAnalytics> {
  const res = await getPaymentApiClient().get<PaymentBusinessAnalytics>("/analytics/business", params(range));
  return res.data;
}

export type BusinessDashboardBundle = {
  adventure: AdventureBusinessAnalytics | null;
  session: SessionBusinessAnalytics | null;
  payment: PaymentBusinessAnalytics | null;
  failed: Array<"adventure" | "session" | "payment">;
};

export async function fetchBusinessDashboard(range: Range): Promise<BusinessDashboardBundle> {
  const [adventure, session, payment] = await Promise.allSettled([
    fetchAdventureBusiness(range),
    fetchSessionBusiness(range),
    fetchPaymentBusiness(range),
  ]);

  const failed: BusinessDashboardBundle["failed"] = [];
  if (adventure.status === "rejected") failed.push("adventure");
  if (session.status === "rejected") failed.push("session");
  if (payment.status === "rejected") failed.push("payment");

  if (failed.length === 3) {
    throw new Error("All business analytics services failed");
  }

  return {
    adventure: adventure.status === "fulfilled" ? adventure.value : null,
    session: session.status === "fulfilled" ? session.value : null,
    payment: payment.status === "fulfilled" ? payment.value : null,
    failed,
  };
}

export type AcquiredAccountsBundle = {
  rows: AcquiredAccountRow[];
  total: number;
  deletedCount: number | null;
  includeDeleted: boolean;
  failed: AccountsActivityDomain[];
};

async function fetchActivityInBatches<T>(
  client: ReturnType<typeof getSessionApiClient>,
  userIds: string[],
): Promise<T[]> {
  const batches = await Promise.all(
    chunk(userIds, ACTIVITY_BATCH_SIZE).map((ids) =>
      client.post<{ users: T[] }>("/analytics/business/users-activity", { userIds: ids }).then((r) => r.data.users),
    ),
  );
  return batches.flat();
}

/**
 * Every listed account of the period, enriched with Session and Payment activity (batched).
 * Adventure failure rejects; a Session/Payment failure only blanks its columns.
 * @see FR-admin-business-kpis (Acquired Accounts Drill-Down)
 */
export async function fetchAcquiredAccounts(params: {
  from: string;
  to: string;
  includeDeleted: boolean;
}): Promise<AcquiredAccountsBundle> {
  const res = await getAdventureApiClient().get<AcquiredAccountsPage>("/analytics/business/accounts", { params });
  const accounts = res.data;
  const userIds = accounts.data.map((account) => account.keycloakId);

  const [session, payment] = await Promise.allSettled([
    fetchActivityInBatches<SessionUserActivity>(getSessionApiClient(), userIds),
    fetchActivityInBatches<PaymentUserActivity>(getPaymentApiClient(), userIds),
  ]);

  const failed: AccountsActivityDomain[] = [];
  if (session.status === "rejected") failed.push("session");
  if (payment.status === "rejected") failed.push("payment");

  return {
    rows: mergeAccountsActivity(
      accounts.data,
      session.status === "fulfilled" ? session.value : null,
      payment.status === "fulfilled" ? payment.value : null,
    ),
    total: accounts.total,
    deletedCount: accounts.deletedCount,
    includeDeleted: accounts.includeDeleted,
    failed,
  };
}

/**
 * Resolves pseudos / characters / campaigns via Adventure, ≤ 1000 IDs per list and call.
 * @see FR-admin-business-kpis (Launched Sessions Drill-Down)
 */
async function fetchAdminLookup(ids: {
  userIds: string[];
  characterIds: string[];
  campaignIds: string[];
}): Promise<AdminLookup> {
  const userChunks = chunk(ids.userIds, LOOKUP_BATCH_SIZE);
  const characterChunks = chunk(ids.characterIds, LOOKUP_BATCH_SIZE);
  const campaignChunks = chunk(ids.campaignIds, LOOKUP_BATCH_SIZE);
  const calls = Math.max(userChunks.length, characterChunks.length, campaignChunks.length);
  const results = await Promise.all(
    Array.from({ length: calls }, (_, i) =>
      getAdventureApiClient()
        .post<AdminLookup>("/analytics/business/lookup", {
          userIds: userChunks[i] ?? [],
          characterIds: characterChunks[i] ?? [],
          campaignIds: campaignChunks[i] ?? [],
        })
        .then((r) => r.data),
    ),
  );
  return results.reduce<AdminLookup>(
    (acc, part) => ({
      users: { ...acc.users, ...part.users },
      characters: { ...acc.characters, ...part.characters },
      campaigns: { ...acc.campaigns, ...part.campaigns },
    }),
    { users: {}, characters: {}, campaigns: {} },
  );
}

async function lookupOrNull(ids: Parameters<typeof fetchAdminLookup>[0]): Promise<AdminLookup | null> {
  try {
    return await fetchAdminLookup(ids);
  } catch {
    return null;
  }
}

export type LaunchedSessionsBundle = {
  sessions: LaunchedSessionSummary[];
  /** null when Adventure could not resolve names (raw IDs are shown) */
  lookup: AdminLookup | null;
};

/**
 * Launched sessions of the period, or every session of one account when `userId` is set.
 * Session failure rejects; an Adventure lookup failure only leaves raw IDs.
 * @see FR-admin-business-kpis (Launched Sessions Drill-Down)
 */
export async function fetchLaunchedSessions(
  params: { from: string; to: string } | { userId: string },
): Promise<LaunchedSessionsBundle> {
  const res = await getSessionApiClient().get<{ sessions: LaunchedSessionSummary[] }>(
    "/analytics/business/sessions",
    { params },
  );
  const sessions = res.data.sessions;
  const extra = "userId" in params ? [params.userId] : [];
  return { sessions, lookup: await lookupOrNull(collectLookupIds(sessions, extra)) };
}

export type LaunchedSessionDetailBundle = {
  session: LaunchedSessionDetail;
  lookup: AdminLookup | null;
};

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
export async function fetchLaunchedSession(id: string): Promise<LaunchedSessionDetailBundle> {
  const res = await getSessionApiClient().get<LaunchedSessionDetail>(
    `/analytics/business/sessions/${encodeURIComponent(id)}`,
  );
  const session = res.data;
  return { session, lookup: await lookupOrNull(collectLookupIds([session])) };
}
