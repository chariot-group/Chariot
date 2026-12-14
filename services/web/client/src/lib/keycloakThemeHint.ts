import type Keycloak from "keycloak-js";
import { readThemePreference, THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

/**
 * Keycloak runs on another origin and cannot read the app's `localStorage`: every redirect to it
 * carries the device theme preference, as `ui_locales` carries the locale. The Keycloak theme
 * (`template.ftl`) applies it before the first paint and remembers it on its own origin.
 * @see FR-frontend-design (Color theme)
 */
export const KEYCLOAK_THEME_PARAM = THEME_STORAGE_KEY;

export function appendThemeHint(url: string, preference: ThemePreference): string {
  const target = new URL(url);
  target.searchParams.set(KEYCLOAK_THEME_PARAM, preference);
  return target.toString();
}

/**
 * Makes every Keycloak login / registration URL carry the preference read at redirect time.
 * keycloak-js builds all of them through `createLoginUrl` (`login`, `register`, `login-required`
 * init, `createRegisterUrl`), so wrapping it once covers every entry point.
 */
export function installKeycloakThemeHint(keycloak: Keycloak): void {
  const createLoginUrl = keycloak.createLoginUrl;
  keycloak.createLoginUrl = async (options) =>
    appendThemeHint(await createLoginUrl.call(keycloak, options), readThemePreference());
}
