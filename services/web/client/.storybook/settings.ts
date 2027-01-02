/** Theme and locale of a story or a docs page, from the toolbar globals or from the page embedding it. */
export const THEMES = ["dark", "light"] as const;
/** Languages of the toolbar, those of the app (`src/i18n/request.ts`); the first one is the default. */
export const LOCALE_NAMES = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch",
  pt: "Português (Brasil)",
  it: "Italiano",
} as const;
export type StoryLocale = keyof typeof LOCALE_NAMES;
export const LOCALES = Object.keys(LOCALE_NAMES) as StoryLocale[];

export type Settings = { theme: (typeof THEMES)[number]; locale: StoryLocale };

const pick = <T extends string>(values: readonly T[], value: unknown) =>
  values.find((candidate) => candidate === value) ?? values[0];

export function toSettings(theme: unknown, locale: unknown): Settings {
  return { theme: pick(THEMES, theme), locale: pick(LOCALES, locale) };
}

/**
 * Settings of the docs page around an embedded story (`inline: false`): Storybook does not forward the
 * toolbar globals to those frames. `null` outside such a frame.
 */
export function embeddingSettings(view: { parent: unknown } & object): Settings | null {
  if (view.parent === view) return null;
  try {
    const root = (view.parent as Window).document.documentElement;
    return root.dataset.theme ? toSettings(root.dataset.theme, root.lang) : null;
  } catch {
    return null; // Cross-origin parent: keep the frame's own globals.
  }
}
