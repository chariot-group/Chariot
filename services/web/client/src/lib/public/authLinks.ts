import { defaultLocale, type Locale } from "@/i18n/request";

/**
 * Links of the public pages to the app: the public pages never load Keycloak (FR-public-site, Authentication on
 * public pages); the app routes ask for the login themselves and come back to where they were opened.
 */

/** Hint cookie set by the app once signed in: no token, no personal data, never an access grant. */
export const SIGNED_IN_HINT_COOKIE = "chariot_signed_in";

/** Query parameter that makes the app open the account creation page instead of the login page. */
export const REGISTER_QUERY = "auth";
export const REGISTER_QUERY_VALUE = "register";

export const builderHref = (locale: Locale = defaultLocale, preselect?: Record<string, string>) => {
  const query = preselect ? new URLSearchParams(preselect).toString() : "";
  return `/${locale}/characters/new/builder${query ? `?${query}` : ""}`;
};

export const appHomeHref = (locale: Locale = defaultLocale) => `/${locale}/welcome`;

export const loginHref = (locale: Locale = defaultLocale) => `/${locale}/welcome`;

export const registerHref = (locale: Locale = defaultLocale) =>
  `/${locale}/welcome?${REGISTER_QUERY}=${REGISTER_QUERY_VALUE}`;

export const checkoutHref = (packId: string, displayName: string, locale: Locale = defaultLocale) =>
  `/${locale}/checkout?${new URLSearchParams({ packId, displayName })}`;

/** Reads the hint cookie from a `document.cookie` string. */
export function hasSignedInHint(cookie: string | undefined | null): boolean {
  if (!cookie) return false;
  return cookie.split(";").some((part) => part.trim() === `${SIGNED_IN_HINT_COOKIE}=1`);
}

/** Hint lifetime: long enough to span visits; a stale hint only leads to the login page (never an access grant). */
const SIGNED_IN_HINT_MAX_AGE_S = 30 * 24 * 60 * 60;

/** Set by the app once authenticated, removed on logout or when no session is found. */
export function writeSignedInHint(signedIn: boolean): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = signedIn
    ? `${SIGNED_IN_HINT_COOKIE}=1; Path=/; Max-Age=${SIGNED_IN_HINT_MAX_AGE_S}; SameSite=Lax${secure}`
    : `${SIGNED_IN_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

/** Whether the app was opened to create an account (`?auth=register`, from a public page). */
export function isRegisterIntent(href: string): boolean {
  try {
    return new URL(href).searchParams.get(REGISTER_QUERY) === REGISTER_QUERY_VALUE;
  } catch {
    return false;
  }
}

/** The same address without the register intent. */
export function withoutRegisterIntent(href: string): string {
  const url = new URL(href);
  url.searchParams.delete(REGISTER_QUERY);
  return url.toString();
}
