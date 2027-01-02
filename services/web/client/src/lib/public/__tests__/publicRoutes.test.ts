import { describe, expect, it, vi } from "vitest";
import {
  isSectionLocale,
  sectionAlternates,
  sectionPath,
  publicPathRedirect,
  translatePublicPath,
} from "@/lib/public/publicRoutes";
import { LATEST_RELEASE_DATE, LEGAL_PAGES_UPDATED_AT } from "@/content/public/contentDates";
import { locales } from "@/i18n/request";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

/** FR-public-site — SEO pages, Indexing */
describe("public routes", () => {
  it("nominal: translated slugs per locale", () => {
    expect(sectionPath("builder", "fr")).toBe("/fr/creer-fiche-personnage-dnd-5e");
    expect(sectionPath("builder", "es")).toBe("/es/crear-hoja-de-personaje-dnd-5e");
  });

  it("nominal: alternates list every supported locale and x-default (en)", () => {
    expect(sectionAlternates("builder")).toEqual({
      fr: "/fr/creer-fiche-personnage-dnd-5e",
      en: "/en/dnd-5e-character-builder",
      es: "/es/crear-hoja-de-personaje-dnd-5e",
      de: "/de/dnd-5e-charakterbogen-erstellen",
      pt: "/pt/criar-ficha-de-personagem-dnd-5e",
      it: "/it/creare-scheda-personaggio-dnd-5e",
      "x-default": "/en/dnd-5e-character-builder",
    });
  });

  it("failure: a slug served under another locale is not that section's page (404)", () => {
    expect(isSectionLocale("builder", "dnd-5e-character-builder", "fr")).toBe(false);
    expect(isSectionLocale("builder", "dnd-5e-character-builder", "nl")).toBe(false);
    expect(isSectionLocale("builder", "dnd-5e-character-builder", "en")).toBe(true);
  });
});

describe("sitemap and robots", () => {
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);

  it("nominal: public pages of every locale on chariot.tools, with alternates", () => {
    expect(urls).toContain("https://chariot.tools/fr");
    expect(urls).toContain("https://chariot.tools/es/crear-hoja-de-personaje-dnd-5e");
    const builder = entries.find((entry) => entry.url === "https://chariot.tools/fr/creer-fiche-personnage-dnd-5e");
    expect(builder?.alternates?.languages).toMatchObject({
      "x-default": "https://chariot.tools/en/dnd-5e-character-builder",
    });
    // Home, builder landing and 4 legal pages, per locale.
    expect(urls).toHaveLength(6 * locales.length);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("nominal: every entry has an editorial lastmod and an English x-default", () => {
    for (const entry of entries) {
      expect(entry.lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const xDefault = (entry.alternates?.languages as Record<string, string>)["x-default"];
      expect(xDefault).toMatch(/^https:\/\/chariot\.tools\/en(\/|$)/);
    }
  });

  it("nominal: the pages that describe the app take the latest release date; legal pages keep their own", () => {
    for (const url of ["https://chariot.tools/fr", "https://chariot.tools/en/dnd-5e-character-builder"]) {
      expect(entries.find((e) => e.url === url)?.lastModified, url).toBe(LATEST_RELEASE_DATE);
    }
    expect(entries.find((e) => e.url === "https://chariot.tools/fr/TOS")?.lastModified).toBe(LEGAL_PAGES_UPDATED_AT);
  });

  it("edge: no guide, class, race, PDF or « What's new » page is listed any more", () => {
    expect(
      urls.some((url) =>
        /guides-dnd-5e|dnd-5e-guides|guias-dnd-5e|classes|clases|races|razas|pdf|nouveautes|whats-new|novedades/.test(
          url,
        ),
      ),
    ).toBe(false);
  });

  it("edge: app, builder and guest routes are never listed", () => {
    expect(urls.some((url) => /\/(welcome|characters|campaigns|checkout)\b/.test(url))).toBe(false);
  });

  it("robots points to the sitemap of chariot.tools", () => {
    expect(robots().sitemap).toBe("https://chariot.tools/sitemap.xml");
  });

  it("failure: the integration environment disallows every crawler", () => {
    vi.stubEnv("NEXT_PUBLIC_ENV_NAME", "integration");
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    vi.unstubAllEnvs();
  });
});

describe("translated slugs across locales (FR-public-site — SEO pages)", () => {
  it("redirects a French builder slug under /en to the English landing page", () => {
    expect(publicPathRedirect("/en/creer-fiche-personnage-dnd-5e")).toBe("/en/dnd-5e-character-builder");
    expect(publicPathRedirect("/es/dnd-5e-character-builder/")).toBe("/es/crear-hoja-de-personaje-dnd-5e");
  });

  it("leaves right or non-SEO paths alone", () => {
    expect(publicPathRedirect("/en/dnd-5e-character-builder")).toBeNull();
    expect(publicPathRedirect("/fr/welcome")).toBeNull();
    expect(publicPathRedirect("/")).toBeNull();
  });

  it("failure: a removed guide, class, race, PDF or « What's new » URL is no public section (the page answers 404)", () => {
    for (const path of [
      "/en/dnd-5e-guides/inconnu",
      "/en/classes-dnd-5e/paladin",
      "/fr/races-dnd-5e/elf",
      "/en/nouveautes",
      "/es/fiche-personnage-dnd-5e-pdf",
    ]) {
      expect(publicPathRedirect(path), path).toBeNull();
    }
    expect(translatePublicPath("/fr/creer-fiche-personnage-dnd-5e", "es")).toBe("/es/crear-hoja-de-personaje-dnd-5e");
    expect(translatePublicPath("/TOS", "en")).toBe("/en/TOS");
  });
});
