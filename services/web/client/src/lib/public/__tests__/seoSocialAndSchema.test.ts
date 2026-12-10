import { describe, expect, it } from "vitest";
import { getHomepageMetadata, getHomepageStructuredData, getLegalMetadata } from "@/lib/public/seo";
import { SHOWCASE_ASSETS } from "@/constants/public/showcase-assets";

const LOCALES = ["fr", "en", "es"] as const;
const LEGAL_PAGES = ["tou", "tos", "privacyPolicy", "legalNotice"] as const;

const softwareApplication = (locale: string) =>
  getHomepageStructuredData(locale).find((node) => node["@type"] === "SoftwareApplication") as Record<string, unknown>;

describe("public social images and app structured data (FR-public-site — Indexing)", () => {
  it("nominal: the home app schema offers a free account and points to static app screenshots", () => {
    for (const locale of LOCALES) {
      const app = softwareApplication(locale);
      expect(app.offers).toEqual({ "@type": "Offer", price: "0", priceCurrency: "EUR" });
      expect(app.image).toBe(`https://chariot.tools${SHOWCASE_ASSETS.features.characterBuilder}`);
      expect(app.screenshot).toHaveLength(Object.keys(SHOWCASE_ASSETS.features).length);
      for (const url of app.screenshot as string[])
        expect(url).toMatch(/^https:\/\/chariot\.tools\/site\/showcase\/.+\.webp$/);
    }
  });

  it("edge: the home leaves its social images to the generated routes; legal pages copy the resolved parent card", () => {
    const parentCard = {
      openGraph: { images: [{ url: "https://chariot.tools/fr/opengraph-image-o1kegr?abc" }] },
      twitter: { images: [{ url: "https://chariot.tools/fr/twitter-image-o1kegr?def" }] },
    } as unknown as Parameters<typeof getLegalMetadata>[3];
    for (const locale of LOCALES) {
      const home = getHomepageMetadata(locale);
      expect(home.openGraph).not.toHaveProperty("images");
      expect(home.twitter).not.toHaveProperty("images");
      for (const page of LEGAL_PAGES) {
        const legal = getLegalMetadata(locale, page, `/${page}`, parentCard);
        expect(legal.openGraph?.images).toBe(parentCard?.openGraph?.images);
        expect(legal.twitter?.images).toBe(parentCard?.twitter?.images);
        // Without resolved parent metadata, no hand-written fallback URL is invented.
        expect(getLegalMetadata(locale, page, `/${page}`).openGraph?.images).toBeUndefined();
      }
    }
  });

  it("guard: no structured data points to the unhashed social card route, which serves the app's HTML", () => {
    for (const locale of [...LOCALES, "xx"]) {
      expect(JSON.stringify(getHomepageStructuredData(locale))).not.toMatch(/opengraph-image|twitter-image/);
    }
  });
});
