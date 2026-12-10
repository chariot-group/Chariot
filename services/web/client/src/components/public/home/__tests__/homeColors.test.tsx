import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroSection } from "@/components/public/home/HeroSection";
import { FeaturesSection } from "@/components/public/home/FeaturesSection";
import { SectionAccent, TONE_FILL, TONE_TEXT } from "@/components/public/home/publicTones";
import fr from "@/../messages/fr.json";
import en from "@/../messages/en.json";
import es from "@/../messages/es.json";

const render = (node: ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={fr}>
      {node}
    </NextIntlClientProvider>,
  );

describe("public home colors (docs/design.md §2.5, FR-public-site)", () => {
  it("nominal: each key feature carries its domain color, as a colored dot, never as a number nor an icon tile", () => {
    const features = render(<FeaturesSection />);
    // Same meaning as in the app: the General tab is blue, combat is red (design.md §2.3).
    expect([...features.matchAll(/role="tab"[^>]*data-tone="(\w+)"/g)].map((match) => match[1])).toEqual([
      "violet",
      "blue",
      "pink",
      "red",
      "yellow",
    ]);
    expect(features).toContain('data-testid="feature-dot"');
    expect(features).not.toContain('data-testid="feature-number"');
    expect(features).toContain("bg-primary");
    // No icon tile anywhere in the section (design.md §2.5, 2026-12-10).
    expect(features).not.toMatch(/bg-(primary|blue|green|red|pink|yellow)\/15/);
    expect(features).not.toContain('<svg class="lucide lucide-check');
  });

  it("edge: the hero highlights « D&D 5e » in every locale and keeps it on one line", () => {
    for (const messages of [fr, en, es]) {
      expect(messages.public.hero.builderTitle).toContain("<accent>D&D 5e</accent>");
      // The hero speaks of the whole game, not the builder alone (FR-public-site — Hero, 2026-12-10).
      expect(messages.public.hero.builderTitle).not.toMatch(/fiche|sheet|hoja/i);
      expect(messages.public.hero.builderSubtitle).toMatch(/initiative|iniciativa/i);
      // The public site never says « Codex » (FR-public-site, 2026-12-10).
      expect(JSON.stringify(messages.public, (_key, value) => value)).not.toMatch(/:"[^"]*codex/i);
    }
    const html = render(<HeroSection />);
    expect(html).toContain('<span class="whitespace-nowrap text-primary-light text-shadow-none">D&amp;D 5e</span>');
    expect(html).not.toContain("&lt;accent&gt;");
  });

  it("guard: color is decoration only — accents are hidden from assistive tech and every tone maps to a token", () => {
    const html = renderToStaticMarkup(<SectionAccent tone="yellow" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("bg-yellow");
    for (const map of [TONE_FILL, TONE_TEXT]) {
      expect(Object.values(map).join(" ")).not.toMatch(/#|rgb|\[/);
    }
  });
});
