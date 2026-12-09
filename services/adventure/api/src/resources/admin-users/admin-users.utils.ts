import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';

/**
 * Pure helpers of the admin user directory: merge, search, sort, paginate, CSV.
 * @see FR-admin-user-directory
 */

export const DIRECTORY_PAGE_SIZE = 25;
export const DIRECTORY_MAX_PAGE_SIZE = 100;

export const DIRECTORY_SORT_FIELDS = [
  'registeredAt',
  'lastLoginAt',
  'lastSeenAt',
] as const;
export type DirectorySortField = (typeof DIRECTORY_SORT_FIELDS)[number];
export type SortOrder = 'asc' | 'desc';
export type TriState = 'all' | 'yes' | 'no';

/** Chariot account fields the directory reads (Mongo `User`). */
export interface DirectoryAccount {
  keycloakId: string;
  preferredLocale?: string | null;
  newsletterOptIn?: boolean | null;
  newsletterConsentAt?: Date | null;
  lastLoginAt?: Date | null;
  lastSeenAt?: Date | null;
}

export interface DirectoryRow {
  keycloakId: string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  emailVerified: boolean;
  /** False when the user never called the API (no Chariot account yet). */
  hasAccount: boolean;
  newsletterOptIn: boolean;
  newsletterConsentAt: string | null;
  locale: string | null;
  registeredAt: string | null;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
}

export interface DirectoryQuery {
  search: string;
  verified: TriState;
  newsletter: TriState;
  sort: DirectorySortField;
  order: SortOrder;
  page: number;
  limit: number;
}

/** Keycloak names service account users `service-account-<clientId>`. */
const SERVICE_ACCOUNT_PREFIX = 'service-account-';

function iso(date: Date | string | null | undefined): string | null {
  if (!date) return null;
  const d = date instanceof Date ? date : new Date(date);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function buildDisplayName(
  firstName: string | null,
  lastName: string | null,
  username: string,
): string {
  const full = [firstName, lastName].filter(Boolean).join(' ');
  return full || username;
}

/** One row per Keycloak realm user (service accounts excluded), enriched with its Chariot account. */
export function mergeDirectory(
  keycloakUsers: UserRepresentation[],
  accounts: DirectoryAccount[],
): DirectoryRow[] {
  const byId = new Map(accounts.map((a) => [a.keycloakId, a]));
  const rows: DirectoryRow[] = [];
  for (const kc of keycloakUsers) {
    if (!kc.id) continue;
    const username = kc.username ?? '';
    if (username.startsWith(SERVICE_ACCOUNT_PREFIX)) continue;
    const account = byId.get(kc.id);
    const firstName = clean(kc.firstName);
    const lastName = clean(kc.lastName);
    rows.push({
      keycloakId: kc.id,
      username,
      email: clean(kc.email),
      firstName,
      lastName,
      displayName: buildDisplayName(firstName, lastName, username),
      emailVerified: kc.emailVerified === true,
      hasAccount: Boolean(account),
      newsletterOptIn: account?.newsletterOptIn === true,
      newsletterConsentAt: iso(account?.newsletterConsentAt),
      locale:
        clean(account?.preferredLocale) ?? clean(kc.attributes?.locale?.[0]),
      registeredAt:
        typeof kc.createdTimestamp === 'number'
          ? new Date(kc.createdTimestamp).toISOString()
          : null,
      lastLoginAt: iso(account?.lastLoginAt),
      lastSeenAt: iso(account?.lastSeenAt),
    });
  }
  return rows;
}

function pickTriState(value: unknown): TriState {
  return value === 'yes' || value === 'no' ? value : 'all';
}

function toPositiveInt(value: unknown, fallback: number): number {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Query string → normalized query; unknown or invalid values fall back to defaults. */
export function parseDirectoryQuery(
  raw: Record<string, unknown>,
): DirectoryQuery {
  const sort = DIRECTORY_SORT_FIELDS.includes(raw.sort as DirectorySortField)
    ? (raw.sort as DirectorySortField)
    : 'registeredAt';
  return {
    search:
      typeof raw.search === 'string' ? raw.search.trim().slice(0, 200) : '',
    verified: pickTriState(raw.verified),
    newsletter: pickTriState(raw.newsletter),
    sort,
    order: raw.order === 'asc' ? 'asc' : 'desc',
    page: toPositiveInt(raw.page, 1),
    limit: Math.min(
      toPositiveInt(raw.limit, DIRECTORY_PAGE_SIZE),
      DIRECTORY_MAX_PAGE_SIZE,
    ),
  };
}

function matchesTriState(value: boolean, filter: TriState): boolean {
  return filter === 'all' || (filter === 'yes') === value;
}

/** Case-insensitive partial match on e-mail, username, first name, last name and Keycloak ID. */
export function filterDirectory(
  rows: DirectoryRow[],
  query: Pick<DirectoryQuery, 'search' | 'verified' | 'newsletter'>,
): DirectoryRow[] {
  const needle = query.search.toLocaleLowerCase('fr');
  return rows.filter((row) => {
    if (!matchesTriState(row.emailVerified, query.verified)) return false;
    if (!matchesTriState(row.newsletterOptIn, query.newsletter)) return false;
    if (!needle) return true;
    return [
      row.email,
      row.username,
      row.firstName,
      row.lastName,
      row.keycloakId,
    ]
      .filter((v): v is string => Boolean(v))
      .some((v) => v.toLocaleLowerCase('fr').includes(needle));
  });
}

/** Sort by a date field; empty dates always come last, ties keep a stable username order. */
export function sortDirectory(
  rows: DirectoryRow[],
  field: DirectorySortField,
  order: SortOrder,
): DirectoryRow[] {
  const direction = order === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (av === bv) return a.username.localeCompare(b.username);
    if (av === null) return 1;
    if (bv === null) return -1;
    return (Date.parse(av) - Date.parse(bv)) * direction;
  });
}

export function paginate<T>(items: T[], page: number, limit: number): T[] {
  const start = (page - 1) * limit;
  return items.slice(start, start + limit);
}

/** Neutralizes spreadsheet formulas and quotes the value when it needs it. */
export function csvCell(value: string | null | undefined): string {
  let text = value ?? '';
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[";\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export const NEWSLETTER_CSV_HEADER = [
  'email',
  'prenom',
  'nom',
  'langue',
  'date_consentement',
  'email_verifie',
];

/**
 * Every opted-in account, whatever the table filters: UTF-8 with BOM, `;` separator.
 * Accounts without an e-mail cannot be reached and are left out.
 */
export function toNewsletterCsv(rows: DirectoryRow[]): string {
  const lines = [NEWSLETTER_CSV_HEADER.join(';')];
  for (const row of rows) {
    if (!row.newsletterOptIn || !row.email) continue;
    lines.push(
      [
        row.email,
        row.firstName,
        row.lastName,
        row.locale,
        row.newsletterConsentAt,
        row.emailVerified ? 'oui' : 'non',
      ]
        .map(csvCell)
        .join(';'),
    );
  }
  return `﻿${lines.join('\r\n')}\r\n`;
}
