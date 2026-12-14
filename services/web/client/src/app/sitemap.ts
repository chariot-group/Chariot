import type { MetadataRoute } from "next";
import { locales } from "@/i18n/request";
import { LATEST_RELEASE_DATE, LEGAL_PAGES_UPDATED_AT, PUBLIC_PAGES_UPDATED_AT } from "@/content/public/contentDates";
import { LEGAL_PATHS, sectionAlternates, sectionPath } from "@/lib/public/publicRoutes";
import { getSiteBaseUrl } from "@/lib/public/seo";

/**
 * Public pages only (home, builder landing pages, legal pages), with their `hreflang` alternates; app, builder and
 * guest routes are never listed. The pages that
 * describe the app take the date of the latest release note as `lastmod`, so each release moves them.
 * @see FR-public-site — Indexing
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteBaseUrl().origin;
  const absolute = (languages: Record<string, string>) =>
    Object.fromEntries(Object.entries(languages).map(([lang, path]) => [lang, `${origin}${path}`]));
  const entries: MetadataRoute.Sitemap = [];
  const add = (
    path: string,
    languages: Record<string, string>,
    priority: number,
    changeFrequency: "weekly" | "monthly" | "yearly",
    lastModified: string = PUBLIC_PAGES_UPDATED_AT,
  ) =>
    entries.push({
      url: `${origin}${path}`,
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages: absolute(languages) },
    });

  const homeLanguages: Record<string, string> = Object.fromEntries(locales.map((locale) => [locale, `/${locale}`]));
  homeLanguages["x-default"] = "/en";

  for (const locale of locales) {
    add(`/${locale}`, homeLanguages, 1, "weekly", LATEST_RELEASE_DATE);
    add(sectionPath("builder", locale), sectionAlternates("builder"), 0.9, "monthly", LATEST_RELEASE_DATE);
    for (const legal of LEGAL_PATHS) {
      const languages: Record<string, string> = Object.fromEntries(
        locales.map((other) => [other, `/${other}${legal}`]),
      );
      languages["x-default"] = `/en${legal}`;
      add(`/${locale}${legal}`, languages, 0.2, "yearly", LEGAL_PAGES_UPDATED_AT);
    }
  }
  return entries;
}
