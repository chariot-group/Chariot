/** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */

export const ACCOUNTS_PAGE_SIZE = 25;
/** Max user IDs per Session/Payment users-activity call (server cap). */
export const ACTIVITY_BATCH_SIZE = 1000;

export type AccountIdentityStatus = "ok" | "deleted" | "unavailable";

export type AcquiredAccount = {
  keycloakId: string;
  createdAt: string | null;
  lastSeenAt: string | null;
  balance: number;
  identity: AccountIdentityStatus;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
};

export type AcquiredAccountsPage = {
  data: AcquiredAccount[];
  total: number;
  /** Period accounts deleted in Keycloak; null when Keycloak could not be read */
  deletedCount: number | null;
  includeDeleted: boolean;
};

export type SessionUserActivity = {
  userId: string;
  launchedTables: number;
};

export type PaymentUserActivity = {
  userId: string;
  purchases: number;
  totalSpentCents: number;
};

export type AcquiredAccountRow = AcquiredAccount & {
  /** null when the Session service failed */
  launchedTables: number | null;
  /** null when the Payment service failed */
  purchases: number | null;
  totalSpentCents: number | null;
};

export type AccountsActivityDomain = "session" | "payment";

/** Joins Session and Payment activity onto the Adventure page; a failed domain leaves null values. */
export function mergeAccountsActivity(
  accounts: AcquiredAccount[],
  session: SessionUserActivity[] | null,
  payment: PaymentUserActivity[] | null,
): AcquiredAccountRow[] {
  const sessionByUser = new Map((session ?? []).map((row) => [row.userId, row]));
  const paymentByUser = new Map((payment ?? []).map((row) => [row.userId, row]));

  return accounts.map((account) => {
    const sessionRow = sessionByUser.get(account.keycloakId);
    const paymentRow = paymentByUser.get(account.keycloakId);
    return {
      ...account,
      launchedTables: session ? (sessionRow?.launchedTables ?? 0) : null,
      purchases: payment ? (paymentRow?.purchases ?? 0) : null,
      totalSpentCents: payment ? (paymentRow?.totalSpentCents ?? 0) : null,
    };
  });
}

/** Text shown in the pseudo column for accounts whose Keycloak identity could not be read. */
export function identityFallbackLabel(identity: AccountIdentityStatus): string | null {
  if (identity === "deleted") {
    return "Compte supprimé";
  }
  if (identity === "unavailable") {
    return "Identité indisponible";
  }
  return null;
}

export function totalPages(total: number, limit: number): number {
  if (limit <= 0 || total <= 0) {
    return 1;
  }
  return Math.ceil(total / limit);
}

export function formatDateTime(value: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Card title: listed count, plus how many deleted accounts are hidden so it reconciles with the funnel. */
export function accountsCountLabel(total: number, deletedCount: number | null, includeDeleted: boolean): string {
  const base = `${total} compte${total > 1 ? "s" : ""} créé${total > 1 ? "s" : ""}`;
  if (includeDeleted || !deletedCount) {
    return base;
  }
  return `${base} (${deletedCount} supprimé${deletedCount > 1 ? "s" : ""} masqué${deletedCount > 1 ? "s" : ""})`;
}

/** Admin payments list pre-filtered on one user (FR-admin-table-deep-links, Pre-filtered user view). */
export function userPaymentsHref(keycloakId: string): string {
  return `/payments?userId=${encodeURIComponent(keycloakId)}`;
}

/** Reads the `userId` filter from the payments page query string; blank values are ignored. */
export function paymentsUserFilterFromQuery(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export type AccountSortKey = "createdAt" | "balance" | "lastSeenAt" | "launchedTables" | "totalSpentCents";
export type SortDir = "asc" | "desc";
export type AccountSort = { key: AccountSortKey; dir: SortDir };

export const DEFAULT_ACCOUNT_SORT: AccountSort = { key: "createdAt", dir: "desc" };

function sortValue(row: AcquiredAccountRow, key: AccountSortKey): number | null {
  if (key === "createdAt" || key === "lastSeenAt") {
    const value = row[key];
    if (!value) return null;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
  }
  const value = row[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Sorts the whole period list. Empty values always last; ties keep the most recent creation first.
 * @see FR-admin-business-kpis (Acquired Accounts Drill-Down)
 */
export function sortAccounts(rows: AcquiredAccountRow[], sort: AccountSort): AcquiredAccountRow[] {
  const created = (row: AcquiredAccountRow) => sortValue(row, "createdAt") ?? 0;
  return [...rows].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) {
      return sort.dir === "asc" ? va - vb : vb - va;
    }
    return created(b) - created(a);
  });
}

/** Next sort after a header click: a new column starts descending, the same column toggles. */
export function nextAccountSort(current: AccountSort, key: AccountSortKey): AccountSort {
  if (current.key !== key) {
    return { key, dir: "desc" };
  }
  return { key, dir: current.dir === "desc" ? "asc" : "desc" };
}

export function paginate<T>(rows: T[], page: number, size: number): T[] {
  const start = (Math.max(1, page) - 1) * size;
  return rows.slice(start, start + size);
}

export function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
