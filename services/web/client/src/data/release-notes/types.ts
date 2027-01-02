import type { Locale } from '@/i18n/request';

export type SupportedLocale = Locale;

/** Locales every note has; notes older than #1631 lack the others and are shown in English (FR-release-notes). */
type OriginalLocale = 'fr' | 'en' | 'es';

export interface ReleaseNoteHighlight {
  text: string;
}

export interface ReleaseNoteTranslation {
  title: string;
  highlights: ReleaseNoteHighlight[];
}

export interface ReleaseNote {
  version: string;
  date: string;
  translations: Record<OriginalLocale, ReleaseNoteTranslation> & Partial<Record<SupportedLocale, ReleaseNoteTranslation>>;
}
