import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FEATURES, FeaturesSection, nextFeatureIndex } from "@/components/public/home/FeaturesSection";
import { CHARIOT_CHROME_THEME, SHOWCASE_SCREEN_PADDING_CLASS } from "@/components/public/home/ShowcaseBrowserFrame";
import {
  SHOWCASE_ASSETS,
  SHOWCASE_MOBILE_IMAGE_DIMENSIONS,
  SHOWCASE_PHONE_VIEWPORT,
} from "@/constants/public/showcase-assets";
import { registerHref } from "@/lib/public/authLinks";
import fr from "@/../messages/fr.json";
import en from "@/../messages/en.json";
import es from "@/../messages/es.json";

const render = (initialIndex?: number) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={fr}>
      <FeaturesSection initialIndex={initialIndex} />
    </NextIntlClientProvider>,
  );

const escape = (text: string) => renderToStaticMarkup(<>{text}</>);
const combatIndex = FEATURES.findIndex((feature) => feature.key === "combat");
const sessionsIndex = FEATURES.findIndex((feature) => feature.key === "sessions");

describe("illustrated browser frame (FR-public-site — Chariot colors)", () => {
  it("nominal: every color of the mockup theme is a Chariot token", () => {
    const values = Object.values(CHARIOT_CHROME_THEME);
    expect(values.length).toBeGreaterThanOrEqual(20);
    for (const value of values) expect(value).toMatch(/^var\(--[a-z-]+\)$/);
    expect(CHARIOT_CHROME_THEME.frame).toBe("var(--background)");
    expect(CHARIOT_CHROME_THEME.omniboxBg).toBe("var(--gray-middle-light)");
  });

  it("edge: the desktop screenshot sits on a few pixels of Chariot background", () => {
    expect(SHOWCASE_SCREEN_PADDING_CLASS).toBe("bg-background p-2");
    const html = render();
    expect(html.match(new RegExp(SHOWCASE_SCREEN_PADDING_CLASS, "g"))).toHaveLength(1);
  });

  it("guard: no stock Chrome or hardcoded neutral color on the frame (window dots aside)", () => {
    const html = render();
    expect(html).not.toMatch(/bg-black\/|#3C4043|#9AA0A6/i);
  });
});

describe("mobile phone frame (FR-public-site — key features, decision 2026-12-13)", () => {
  const mobilePart = (html: string) =>
    html.slice(html.indexOf('class="md:hidden"'), html.indexOf('class="hidden md:block"'));

  it("nominal: below md the screenshot sits in a centred phone, at most 18rem, with no browser chrome", () => {
    const mobile = mobilePart(render());
    expect(mobile).toContain('data-testid="showcase-phone-frame"');
    expect(mobile).toContain("max-w-[18rem]");
    expect(mobile).toContain("mx-auto");
    expect(mobile).not.toContain("chariot.tools");
    expect(mobile).not.toMatch(/#ff5f57|#febc2e|#28c840/i);
    expect(mobile).toContain(`alt="${escape(fr.public.features.builder.alt)}"`);
  });

  it("edge: every mobile screenshot keeps the 393×852 phone ratio", () => {
    const ratio = SHOWCASE_PHONE_VIEWPORT.width / SHOWCASE_PHONE_VIEWPORT.height;
    for (const { width, height } of Object.values(SHOWCASE_MOBILE_IMAGE_DIMENSIONS)) {
      expect(width / height).toBeCloseTo(ratio, 3);
    }
  });

  it("edge: every mobile screenshot file really has its declared size (no leftover crop)", () => {
    for (const [id, src] of Object.entries(SHOWCASE_ASSETS.featuresMobile)) {
      const file = readFileSync(join(process.cwd(), "public", src));
      expect(webpSize(file), id).toEqual(
        SHOWCASE_MOBILE_IMAGE_DIMENSIONS[id as keyof typeof SHOWCASE_MOBILE_IMAGE_DIMENSIONS],
      );
    }
  });

  it("guard: the phone decoration is hidden from assistive technology; the desktop keeps the browser frame only", () => {
    const html = render();
    const mobile = mobilePart(html);
    expect(mobile).toMatch(
      /aria-hidden="true"[^>]*data-testid="showcase-phone-status-bar"|data-testid="showcase-phone-status-bar"[^>]*aria-hidden="true"/,
    );
    expect(mobile).not.toMatch(/<img(?![^>]*alt=)[^>]*>/);
    const desktop = html.slice(html.indexOf('class="hidden md:block"'));
    expect(desktop).not.toContain('data-testid="showcase-phone-frame"');
  });
});

describe("home key features section (FR-public-site — Home page, section 4)", () => {
  it("nominal: lists every key feature as a tab; the selected one shows its screenshot and its key point cards", () => {
    const html = render(combatIndex);
    expect(html.match(/role="tab"/g)).toHaveLength(5);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-selected="true"[^>]*data-tone="red"/);
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('src="/site/showcase/combat-tracker.webp"');
    for (const point of fr.public.features.combat.points) {
      expect(html).toContain(escape(point.title));
      expect(html).toContain(escape(point.text));
    }
    // Image first (left from lg), cards after it (right from lg, under it below): DOM order, no order classes.
    expect(html.indexOf("feature-points")).toBeGreaterThan(html.indexOf("https://chariot.tools"));
    expect(html).toContain("lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)]");
    expect(html).not.toMatch(/lg:order-/);
    // Server render: autoplay controls are there (motion preference is only known on the client).
    expect(html).toContain('data-testid="features-autoplay-toggle"');
    expect(html).toContain(`aria-label="${escape(fr.public.features.autoplayPause)}"`);
    // No account action in the section (2026-12-11): the hero, header and final call to action carry it.
    expect(html).not.toContain(escape(registerHref("fr")));
    expect(html).not.toContain("Créer mon compte gratuit");
    expect(html).not.toContain('aria-roledescription="carousel"');
  });

  it("nominal: the character builder is the first feature, with its own screenshot; campaigns are no tab", () => {
    expect(FEATURES.map((feature) => feature.key)).toEqual([
      "builder",
      "characterSheet",
      "sessions",
      "combat",
      "codex",
    ]);
    const html = render(0);
    expect(html).toContain('src="/site/showcase/character-builder.webp"');
    expect(html).not.toContain(escape("Campagnes, groupes et PNJ"));
  });

  it("edge: live sessions show the lobby screenshot, desktop and phone, never a stand-in", () => {
    const html = render(sessionsIndex);
    for (const point of fr.public.features.sessions.points) expect(html).toContain(escape(point.title));
    expect(html).toContain('src="/site/showcase/live-session.webp"');
    expect(html).toContain('src="/site/showcase/live-session-mobile.webp"');
    expect(html).toContain(`alt="${escape(fr.public.features.sessions.alt)}"`);
    expect(html).not.toContain(">03<");
    expect(html).not.toContain('data-testid="feature-illustration"');
  });

  it("nominal: every feature has its own screenshot file, desktop and mobile", () => {
    const ids = FEATURES.map((feature) => feature.screenshot);
    expect(new Set(ids).size).toBe(FEATURES.length);
    for (const index of FEATURES.keys()) {
      const html = render(index);
      expect(html).toContain('src="/site/showcase/');
      expect(html).toContain("showcase-chrome-frame");
    }
  });

  it("edge: arrow keys wrap around, Home and End jump to the ends (tabs pattern)", () => {
    const last = FEATURES.length - 1;
    expect(nextFeatureIndex("ArrowDown", last, FEATURES.length)).toBe(0);
    expect(nextFeatureIndex("ArrowRight", 0, FEATURES.length)).toBe(1);
    expect(nextFeatureIndex("ArrowUp", 0, FEATURES.length)).toBe(last);
    expect(nextFeatureIndex("Home", 3, FEATURES.length)).toBe(0);
    expect(nextFeatureIndex("End", 0, FEATURES.length)).toBe(last);
  });

  it("guard: other keys do nothing, and every feature is translated in the 3 locales", () => {
    expect(nextFeatureIndex("Enter", 2, FEATURES.length)).toBeUndefined();
    for (const messages of [fr, en, es]) {
      for (const { key, screenshot } of FEATURES) {
        const entry: { title: string; points: { title: string; text: string }[]; alt?: string } =
          messages.public.features[key];
        expect(entry.title).toBeTruthy();
        expect(entry.points).toHaveLength(3);
        for (const point of entry.points) expect(point.title && point.text).toBeTruthy();
        expect(screenshot).toBeTruthy();
        expect(entry.alt).toBeTruthy();
      }
    }
  });
});

/** Width and height read from a WebP header (lossy `VP8 `, lossless `VP8L` or extended `VP8X`). */
function webpSize(file: Buffer): { width: number; height: number } {
  const chunk = file.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + file.readUIntLE(24, 3), height: 1 + file.readUIntLE(27, 3) };
  if (chunk === "VP8L") {
    const bits = file.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
}
