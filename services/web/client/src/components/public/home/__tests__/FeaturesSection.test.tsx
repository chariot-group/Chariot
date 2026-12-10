import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FEATURES, FeaturesSection, nextFeatureIndex } from "@/components/public/home/FeaturesSection";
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
    // Cards left of the image from lg (order classes), under it below.
    expect(html).toMatch(/data-testid="feature-points"[^>]*lg:order-1/);
    expect(html).toContain("lg:order-2");
    // Server render: autoplay controls are there (motion preference is only known on the client).
    expect(html).toContain('data-testid="features-autoplay-toggle"');
    expect(html).toContain(`aria-label="${escape(fr.public.features.autoplayPause)}"`);
    // One account action, said once; the former cards and carousel are gone.
    expect(html.match(new RegExp(fr.public.features.cta, "g"))).toHaveLength(1);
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

  it("edge: live sessions show the lobby screenshot (taller crop on phones), never a stand-in", () => {
    const html = render(sessionsIndex);
    for (const point of fr.public.features.sessions.points) expect(html).toContain(escape(point.title));
    expect(html).toContain('src="/site/showcase/live-session.webp"');
    expect(html).toContain('src="/site/showcase/live-session-mobile.webp"');
    expect(html).toContain("aspect-[1432/2240]");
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
