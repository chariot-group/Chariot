import { locales } from "@/i18n/request";

/**
 * Routes open without an account: the Player space builder and the guest sheet page. Everything else still sends a
 * visitor without a session to the login page.
 * @see FR-character-builder-guest — Access without an account
 */

export const GUEST_BUILDER_PATH = "/characters/new/builder";

/** Guest sheet page, without locale prefix (for the locale-aware router). */
export const guestCharacterPath = (token: string) => `/characters/guest/${encodeURIComponent(token)}`;

/** Absolute guest sheet URL encoded in the PDF QR code. */
export function buildGuestCharacterPageUrl(origin: string, locale: string, token: string): string {
  const safeLocale = locale.trim() || "fr";
  return `${origin.replace(/\/+$/, "")}/${safeLocale}${guestCharacterPath(token)}`;
}

const GUEST_ROUTE = new RegExp(
  `^/(?:${locales.join("|")})(?:/characters/new/builder|/characters/guest/[A-Za-z0-9_-]+)/?$`,
);

/** Whether the path (with its locale prefix) may be shown without an account. */
export function isGuestRoute(pathname: string | null | undefined): boolean {
  return typeof pathname === "string" && GUEST_ROUTE.test(pathname);
}
