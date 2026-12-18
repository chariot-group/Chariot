/**
 * Color theme preference (FR-frontend-design, "Color theme").
 * Stored on the device only; a missing or invalid value means Dark.
 * The light theme is a token override in `globals.css` (`:root[data-theme="light"]`).
 */
export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["dark", "light", "system"];
export const DEFAULT_THEME_PREFERENCE: ThemePreference = "dark";
export const THEME_STORAGE_KEY = "chariot_theme";
export const PREFERS_LIGHT_QUERY = "(prefers-color-scheme: light)";

export function parseThemePreference(value: unknown): ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference) ? (value as ThemePreference) : DEFAULT_THEME_PREFERENCE;
}

export function resolveTheme(preference: ThemePreference, prefersLight: boolean): ResolvedTheme {
  if (preference === "system") return prefersLight ? "light" : "dark";
  return preference;
}

export function readThemePreference(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // localStorage unavailable (private mode, quota exceeded): the choice lasts for this page only
  }
}

export function systemPrefersLight(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(PREFERS_LIGHT_QUERY).matches;
}

export function applyTheme(theme: ResolvedTheme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = theme;
}

/** Theme currently displayed (`data-theme` on `<html>`); Dark when unset or outside the browser. */
export function readAppliedTheme(root?: HTMLElement): ResolvedTheme {
  if (!root && typeof document === "undefined") return "dark";
  return (root ?? document.documentElement).dataset.theme === "light" ? "light" : "dark";
}

/** Applies the stored preference (System resolved from the OS setting). */
export function applyStoredTheme(): ResolvedTheme {
  const theme = resolveTheme(readThemePreference(), systemPrefersLight());
  applyTheme(theme);
  return theme;
}

/**
 * Inline script run in `<head>` before the first paint (no flash of the other theme).
 * Self-contained: it mirrors `applyStoredTheme` without imports.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(p!=="light"&&p!=="system")p="dark";var t=p==="system"?(window.matchMedia&&window.matchMedia(${JSON.stringify(PREFERS_LIGHT_QUERY)}).matches?"light":"dark"):p;var r=document.documentElement;r.dataset.theme=t;}catch(e){}})();`;
