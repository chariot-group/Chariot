import { ALL_RELEASE_NOTES } from "@/data/release-notes/versions";

/**
 * Dates of the public pages for the sitemap `lastmod` (FR-public-site — Indexing). Pages that describe the app follow
 * the latest release note, so every production release that ships a version moves them with a real date; editorial
 * pages keep their own date, bumped only when their text changes, never on a mere rebuild.
 */

/** Last editorial change of the public pages that do not follow the releases (ISO date; fallback of `LATEST_RELEASE_DATE`). */
export const PUBLIC_PAGES_UPDATED_AT = "2026-12-10";

/** Last change of the legal pages (ISO date). */
export const LEGAL_PAGES_UPDATED_AT = "2026-12-10";

/** Most recent `date` of a list of release notes (ISO day), or `fallback` when the list is empty. */
export function latestReleaseDate(notes: readonly { date: string }[], fallback: string): string {
  return notes.reduce((latest, note) => (note.date > latest ? note.date : latest), "") || fallback;
}

/**
 * Date of the latest release (FR-release-notes): `lastmod` of the home and builder landing pages.
 * @see FR-public-site — Indexing
 */
export const LATEST_RELEASE_DATE = latestReleaseDate(ALL_RELEASE_NOTES, PUBLIC_PAGES_UPDATED_AT);
