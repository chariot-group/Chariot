import { describe, expect, it } from "vitest";
import { getHomepageMetadata, getLegalMetadata, getSocialImageContent } from "@/lib/public/seo";

const LOCALES = ["fr", "en", "es"] as const;
const LEGAL_PAGES = ["tou", "tos", "privacyPolicy", "legalNotice"] as const;

/** @see FR-public-site — SEO (titles and descriptions) */
describe("public page titles and descriptions", () => {
  it("nominal: the home title leads with the main query and ends with the brand, within SERP limits", () => {
    for (const locale of LOCALES) {
      const { title, description } = getHomepageMetadata(locale);
      expect(String(title)).toMatch(/D&D 5e/);
      expect(String(title)).toMatch(/\| Chariot$/);
      expect(String(title).length).toBeLessThanOrEqual(60);
      expect(String(description).length).toBeLessThanOrEqual(160);
    }
    expect(String(getHomepageMetadata("fr").title).startsWith("Fiche de personnage D&D 5e")).toBe(true);
  });

  it("edge: short legal titles carry the brand and what the site is", () => {
    for (const locale of LOCALES) {
      for (const page of LEGAL_PAGES) {
        const title = String(getLegalMetadata(locale, page, `/${page}`).title);
        expect(title).toMatch(/\| Chariot, .*D&D 5e/);
        expect(title.length).toBeGreaterThanOrEqual(35);
        expect(title.length).toBeLessThanOrEqual(60);
      }
    }
  });

  it("guard: the social image title drops the brand suffix whatever its case, and an unknown locale falls back", () => {
    expect(getSocialImageContent("fr").title).toBe("Fiche de personnage D&D 5e et outil MJ en français");
    expect(String(getLegalMetadata("xx", "tou", "/TOU").title)).toBe(
      "Conditions générales d'utilisation | Chariot, outil D&D 5e",
    );
  });
});
