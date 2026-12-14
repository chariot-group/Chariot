import { useState, useEffect } from "react";
import { Locale, locales, defaultLocale } from "@/i18n/request";

const LOCALE_STORAGE_KEY = "user-preferred-locale";

/**
 * Hook to manage the user's preferred locale
 * Saves to localStorage and cookie for middleware
 */
export function useLocalePreference() {
    const [preferredLocale, setPreferredLocale] = useState<Locale>(() => {
        if (typeof window === "undefined") return defaultLocale;

        const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
        if (savedLocale && locales.includes(savedLocale)) {
            return savedLocale;
        }

        return detectBrowserLocale();
    });

    useEffect(() => {
        localStorage.setItem(LOCALE_STORAGE_KEY, preferredLocale);
        setCookie(LOCALE_STORAGE_KEY, preferredLocale);
    }, [preferredLocale]);

    const saveLocalePreference = (locale: Locale) => {
        localStorage.setItem(LOCALE_STORAGE_KEY, locale);
        setCookie(LOCALE_STORAGE_KEY, locale);
        setPreferredLocale(locale);
    };

    const getLocalePreference = (): Locale => {
        if (typeof window === "undefined") return defaultLocale;

        const saved = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
        if (saved && locales.includes(saved)) {
            return saved;
        }
        return detectBrowserLocale();
    };

    return {
        preferredLocale,
        saveLocalePreference,
        getLocalePreference,
    };
}

/**
 * Detects browser locale and returns a supported locale
 */
export function detectBrowserLocale(): Locale {
    if (typeof window === "undefined") return defaultLocale;

    // Get browser languages
    const browserLanguages = navigator.languages || [navigator.language];

    // Look for exact match (e.g.: "fr-FR" -> "fr")
    for (const lang of browserLanguages) {
        const shortLang = lang.split("-")[0].toLowerCase() as Locale;
        if (locales.includes(shortLang)) {
            return shortLang;
        }
    }

    // By default, return the default locale
    return defaultLocale;
}

/**
 * Gets preferred locale from localStorage (static function)
 */
export function getStoredLocale(): Locale | null {
    if (typeof window === "undefined") return null;

    const saved = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
    if (saved && locales.includes(saved)) {
        return saved;
    }
    return null;
}

/**
 * Extracts the locale segment from a pathname, if present.
 */
export function getLocaleFromPathname(pathname: string): Locale | null {
  const segment = pathname.split("/")[1];
  return locales.includes(segment as Locale) ? (segment as Locale) : null;
}

/**
 * Returns whether the account locale should replace the current URL locale.
 */
export function shouldSyncAccountLocale(
  preferredLocale: Locale | undefined,
  pathname: string,
): preferredLocale is Locale {
  if (!preferredLocale || !locales.includes(preferredLocale)) {
    return false;
  }

  const urlLocale = getLocaleFromPathname(pathname);
  return urlLocale !== null && urlLocale !== preferredLocale;
}

/**
 * Resolves the locale shown in the profile form: account preference when set, otherwise URL locale.
 */
export function resolveProfileLocale(
  preferredLocale: Locale | undefined,
  urlLocale: Locale,
): Locale {
  if (preferredLocale && locales.includes(preferredLocale)) {
    return preferredLocale;
  }
  return urlLocale;
}

/**
 * Replaces the locale segment in a pathname (e.g. `/fr/profile` → `/en/profile`).
 */
export function replaceLocaleInPath(pathname: string, newLocale: Locale): string {
    const segments = pathname.split("/");

    if (segments.length > 1 && locales.includes(segments[1] as Locale)) {
        segments[1] = newLocale;
        return segments.join("/");
    }

    return `/${newLocale}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

/**
 * Resolves the locale to use for auth flows (Keycloak SSO).
 * Priority: stored preference → URL prefix → browser detection.
 */
export function resolveAuthLocale(pathname?: string): Locale {
    const stored = getStoredLocale();
    if (stored) return stored;

    if (pathname) {
        const fromPath = pathname.split("/")[1] as Locale;
        if (locales.includes(fromPath)) return fromPath;
    }

    return detectBrowserLocale();
}

/**
 * Language of the site at this moment: the locale prefix of the page, else the auth locale.
 * Sent to the API so mails it sends on the user's behalf fall back to it
 * (FR-user-email-verification: E-mail language).
 */
export function getSiteLocale(pathname: string): Locale {
    return getLocaleFromPathname(pathname) ?? resolveAuthLocale(pathname);
}

/**
 * Builds Keycloak login/register options aligned with the user's locale preference. The return lands on the app
 * welcome page: `/{locale}` is the public home page since FR-public-site (Authentication on public pages).
 */
export function buildKeycloakAuthOptions(pathname: string): { locale: Locale; redirectUri: string } {
    const locale = resolveAuthLocale(pathname);

    return {
        locale,
        redirectUri: `${window.location.origin}/${locale}/welcome`,
    };
}

/**
 * Saves preferred locale to localStorage and cookie (static function)
 */
export function saveStoredLocale(locale: Locale): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    setCookie(LOCALE_STORAGE_KEY, locale);
}

/**
 * Sets a cookie
 */
function setCookie(name: string, value: string, days: number = 365): void {
    if (typeof document === "undefined") return;

    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}
