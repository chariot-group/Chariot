import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/request";
import {
  getHomeFaqItems,
  getHomepageMetadata,
  getHomepageStructuredData,
  getLegalMetadata,
  getLegalStructuredData,
  getLocaleSeo,
} from "@/lib/public/seo";
import deMessages from "@/../messages/de.json";
import enMessages from "@/../messages/en.json";
import esMessages from "@/../messages/es.json";
import frMessages from "@/../messages/fr.json";
import itMessages from "@/../messages/it.json";
import ptMessages from "@/../messages/pt.json";
import { SHOWCASE_ASSETS } from "@/constants/public/showcase-assets";

const LEGAL_PAGES = ["tou", "tos", "privacyPolicy", "legalNotice"] as const;

const softwareApplication = (locale: string) =>
  getHomepageStructuredData(locale).find((node) => node["@type"] === "SoftwareApplication") as Record<string, unknown>;

describe("public social images and app structured data (FR-public-site — Indexing)", () => {
  it("nominal: the home app schema offers a free account and points to static app screenshots", () => {
    for (const locale of locales) {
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
    for (const locale of locales) {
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
    for (const locale of [...locales, "xx"]) {
      expect(JSON.stringify(getHomepageStructuredData(locale))).not.toMatch(/opengraph-image|twitter-image/);
    }
  });

  it("nominal: the home FAQPage carries the visible FAQ texts of each locale, in order", () => {
    const visible = { fr: frMessages, en: enMessages, es: esMessages, de: deMessages, pt: ptMessages, it: itMessages };
    for (const locale of locales) {
      const faq = visible[locale].public.faq as Record<string, string>;
      const page = getHomepageStructuredData(locale).find((node) => node["@type"] === "FAQPage") as {
        mainEntity: { name: string; acceptedAnswer: { text: string } }[];
      };
      expect(page.mainEntity).toHaveLength(8);
      page.mainEntity.forEach((entry, index) => {
        expect(entry.name).toBe(faq[`q${index + 1}`]);
        expect(entry.acceptedAnswer.text).toBe(faq[`a${index + 1}`]);
      });
    }
  });

  it("edge: an unknown locale falls back to the English FAQ, with no missing text", () => {
    const items = getHomeFaqItems("xx");
    expect(items).toEqual(getHomeFaqItems("en"));
    for (const item of items) {
      expect(item.question).toEqual(expect.any(String));
      expect(item.answer).toEqual(expect.any(String));
    }
  });

  it("guard: legal pages give the same short description in their meta tag and their WebPage schema", () => {
    for (const locale of locales) {
      for (const page of LEGAL_PAGES) {
        const meta = getLegalMetadata(locale, page, `/${page}`);
        const webPage = getLegalStructuredData(locale, page, `/${page}`).find((node) => node["@type"] === "WebPage");
        expect(webPage?.description).toBe(meta.description);
        expect(webPage?.description).not.toContain(getLocaleSeo(locale).description);
      }
    }
  });
});
