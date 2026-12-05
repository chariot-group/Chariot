/** @see FR-character-sheet-pdf-export */

export type CharacterSheetPdfTheme = "dark" | "light";

export interface CharacterSheetPdfThemeTokens {
  /** Page surface (`--background`). */
  pageBackground: string;
  /** Card surface (`--card`). */
  cardBackground: string;
  /** Pills and tinted bars inside a card (`--gray-middle-light`). */
  raisedBackground: string;
  /** Main text (`--card-foreground`). */
  text: string;
  /** Secondary text (`--muted-foreground`). */
  textMuted: string;
  /** Minor separators only: cards have no border (`--border`). */
  border: string;
  footerText: string;
  /** Violet used as text (`--primary-light` on dark surfaces). */
  link: string;
  blue: string;
  red: string;
  pink: string;
  yellow: string;
  green: string;
  /** Text drawn on an accent fill (prepared badge, filled checkbox). */
  onAccentText: string;
}

/**
 * Dark mirrors the app tokens (`globals.css` `:root`), Light mirrors the app light theme
 * (`:root[data-theme="light"]`): same neutral scale and the same single value per domain hue.
 */
export const CHARACTER_SHEET_PDF_THEMES: Record<CharacterSheetPdfTheme, CharacterSheetPdfThemeTokens> = {
  dark: {
    pageBackground: "#0c0c0f",
    cardBackground: "#17171a",
    raisedBackground: "#1f1f22",
    text: "#f7f7f7",
    textMuted: "#98989c",
    border: "#353538",
    footerText: "#d7d7db",
    link: "#9362ff",
    blue: "#17d0ff",
    red: "#ff2d2d",
    pink: "#e875ff",
    yellow: "#ffc400",
    green: "#9ae201",
    onAccentText: "#0c0c0f",
  },
  light: {
    pageBackground: "#ffffff",
    cardBackground: "#f4f4f6",
    raisedBackground: "#ebebef",
    text: "#141417",
    textMuted: "#5c5c62",
    border: "#dcdce1",
    footerText: "#5c5c62",
    link: "#633bff",
    blue: "#006aff",
    red: "#f22b2b",
    pink: "#ce4fff",
    yellow: "#d46f00",
    green: "#00b538",
    onAccentText: "#ffffff",
  },
};
