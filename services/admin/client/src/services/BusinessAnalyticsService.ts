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
