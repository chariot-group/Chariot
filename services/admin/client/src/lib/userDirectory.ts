/**
 * Pure helpers of the admin user directory (no imports: tested directly by node:test).
 * @see FR-admin-user-directory
 */

export type UserSortField = "registeredAt" | "lastLoginAt" | "lastSeenAt";
export type SortOrder = "asc" | "desc";
export type TriState = "all" | "yes" | "no";

export const USER_DIRECTORY_PAGE_SIZE = 25;

export type DirectoryUser = {
  keycloakId: string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  emailVerified: boolean;
  hasAccount: boolean;
  newsletterOptIn: boolean;
  newsletterConsentAt: string | null;
  locale: string | null;
  registeredAt: string | null;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
};

export type DirectoryUserDetail = DirectoryUser & {
  preferredMeasurementUnit: string | null;
  showBothUnits: boolean;
  balance: number | null;
  history: { date: string; campaignName: string; value: number }[];
  newsletterFeedback: { date: string | null; reasons: string[]; comment: string | null }[];
};

export type UserDirectoryFilters = {
  search: string;
  verified: TriState;
  newsletter: TriState;
  sort: UserSortField;
  order: SortOrder;
  page: number;
};

export const DEFAULT_USER_DIRECTORY_FILTERS: UserDirectoryFilters = {
  search: "",
  verified: "all",
  newsletter: "all",
  sort: "registeredAt",
  order: "desc",
  page: 1,
};

export const NEWSLETTER_REASON_LABELS: Record<string, string> = {
  "too-many-emails": "Trop d'e-mails",
  "not-relevant": "Contenu non pertinent",
  "never-subscribed": "Ne s'est jamais inscrit",
  "no-longer-using": "N'utilise plus Chariot",
  other: "Autre",
};

export const LOCALE_LABELS: Record<string, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch",
  pt: "Português (Brasil)",
  it: "Italiano",
};

/** Query params of `GET /admin/users`; defaults are left out. */
export function buildUserDirectoryParams(filters: UserDirectoryFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {
    sort: filters.sort,
    order: filters.order,
    page: filters.page,
    limit: USER_DIRECTORY_PAGE_SIZE,
  };
  const search = filters.search.trim();
  if (search) params.search = search;
  if (filters.verified !== "all") params.verified = filters.verified;
  if (filters.newsletter !== "all") params.newsletter = filters.newsletter;
  return params;
}

/** Clicking the active column flips the order; another column starts descending (most recent first). */
export function toggleUserSort(
  current: Pick<UserDirectoryFilters, "sort" | "order">,
  field: UserSortField,
): Pick<UserDirectoryFilters, "sort" | "order"> {
  if (current.sort === field) return { sort: field, order: current.order === "desc" ? "asc" : "desc" };
  return { sort: field, order: "desc" };
}

export function newsletterExportFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `chariot-newsletter-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
}
