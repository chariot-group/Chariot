/** Theme and locale of a story or a docs page, from the toolbar globals or from the page embedding it. */
export const THEMES = ["dark", "light"] as const;
export const LOCALES = ["fr", "en", "es"] as const;

export type Settings = { theme: (typeof THEMES)[number]; locale: (typeof LOCALES)[number] };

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
