import { locales, type Locale } from "@/i18n/request";

/**
 * Translated slugs of the public SEO pages: one folder per locale under `app/(public)/[locale]/`. A page reached
 * with another locale's slug is redirected to its translation (`publicPathRedirect`), and every page declares the
 * other locales as `hreflang` alternates.
 * @see FR-public-site — SEO pages
 */
export const PUBLIC_SECTIONS = {
  builder: {
    fr: "creer-fiche-personnage-dnd-5e",
    en: "dnd-5e-character-builder",
    es: "crear-hoja-de-personaje-dnd-5e",
    de: "dnd-5e-charakterbogen-erstellen",
    pt: "criar-ficha-de-personagem-dnd-5e",
    it: "creare-scheda-personaggio-dnd-5e",
  },
} as const satisfies Record<string, Record<Locale, string>>;

export type PublicSection = keyof typeof PUBLIC_SECTIONS;

/** Legal pages: same path in every locale. */
export const LEGAL_PATHS = ["/TOU", "/TOS", "/privacyPolicy", "/legalNotice"] as const;

/** `/{locale}/{section slug}`. */
export function sectionPath(section: PublicSection, locale: Locale): string {
  return `/${locale}/${PUBLIC_SECTIONS[section][locale]}`;
}

/** Whether `locale` is the one the section folder `folderSlug` belongs to (else the page answers 404). */
export function isSectionLocale(section: PublicSection, folderSlug: string, locale: string): locale is Locale {
  return (locales as readonly string[]).includes(locale) && PUBLIC_SECTIONS[section][locale as Locale] === folderSlug;
}

/** `hreflang` alternates of a section page, with the English page as `x-default`. */
export function sectionAlternates(section: PublicSection): Record<string, string> {
  const alternates: Record<string, string> = {};
  for (const locale of locales) alternates[locale] = sectionPath(section, locale);
  // x-default = English, the locale `/` serves when the visitor states no language (FR-public-site — SEO).
  alternates["x-default"] = alternates.en;
  return alternates;
}

/**
 * Path of the same public page in `target`: locale prefix and translated section slug. Paths outside the SEO sections
 * only get their locale prefix replaced.
 */
export function translatePublicPath(pathname: string, target: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && (locales as readonly string[]).includes(segments[0])) segments[0] = target;
  else segments.unshift(target);

  const section = (Object.keys(PUBLIC_SECTIONS) as PublicSection[]).find((key) =>
    Object.values(PUBLIC_SECTIONS[key]).includes(segments[1] as never),
  );
  if (section) segments[1] = PUBLIC_SECTIONS[section][target];
  return `/${segments.join("/")}`;
}

/**
 * Where a public URL written with another locale's slug must go (`/en/creer-fiche-personnage-dnd-5e` →
 * `/en/dnd-5e-character-builder`), or `null` when the path is already right (or not a public SEO page).
 * @see FR-public-site — SEO pages (translated slugs)
 */
export function publicPathRedirect(pathname: string): string | null {
  const [first] = pathname.split("/").filter(Boolean);
  if (!first || !(locales as readonly string[]).includes(first)) return null;
  const normalized = `/${pathname.split("/").filter(Boolean).join("/")}`;
  const translated = translatePublicPath(normalized, first as Locale);
  return translated === normalized ? null : translated;
}
