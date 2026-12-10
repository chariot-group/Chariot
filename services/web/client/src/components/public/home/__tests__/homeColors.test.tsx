import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroSection } from "@/components/public/home/HeroSection";
import { PersonaSection } from "@/components/public/home/PersonaSection";
import { FeaturesSection } from "@/components/public/home/FeaturesSection";
import { SectionAccent, TONE_FILL } from "@/components/public/home/publicTones";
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
  it("nominal: each key feature carries its domain color, as the fill of its selected tab, never as a number nor an icon tile", () => {
    const features = render(<FeaturesSection />);
    // Same meaning as in the app: the General tab is blue, combat is red (design.md §2.3).
    expect([...features.matchAll(/role="tab"[^>]*data-tone="(\w+)"/g)].map((match) => match[1])).toEqual([
      "violet",
      "blue",
      "pink",
      "red",
      "yellow",
    ]);
    // Same joined tab panel as the character sheet tabs: the selected tab is filled with its color.
    expect(features).toContain("rounded-[13px] border-[0.5px] border-frame bg-card");
    expect(features).toMatch(/aria-selected="true"[^>]*data-tone="violet"[^>]*class="[^"]*bg-primary text-on-accent/);
    expect(features).not.toContain('data-testid="feature-dot"');
    expect(features).not.toContain('data-testid="feature-number"');
    // No icon tile anywhere in the section (design.md §2.5, 2026-12-10).
    expect(features).not.toMatch(/bg-(primary|blue|green|red|pink|yellow)\/15/);
    expect(features).not.toContain('<svg class="lucide lucide-check');
  });

  it("edge: the GM / Player switch keeps its icon colors whether selected or not, in the features tab pill", () => {
    const html = render(<PersonaSection />);
    const tabs = [...html.matchAll(/<button[^>]*role="tab"[\s\S]*?<\/button>/g)].map((match) => match[0]);
    expect(tabs).toHaveLength(2);
    const [gm, player] = tabs;
    expect(gm).toContain('aria-selected="true"');
    expect(player).toContain('aria-selected="false"');
    // Selected or not, each icon keeps its tone (GM yellow, Player blue).
    expect(gm).toMatch(/<svg[^>]*text-yellow/);
    expect(player).toMatch(/<svg[^>]*text-blue/);
    // No white-on-black primary button when selected: same pill as the key features tabs.
    expect(gm).toContain("bg-white/[0.06]");
    expect(gm).not.toMatch(/bg-white text-|bg-primary/);
  });

  it("edge: the hero highlights « D&D 5e » in every locale and keeps it on one line", () => {
    for (const messages of [fr, en, es]) {
      expect(messages.public.hero.builderTitle).toContain("<accent>D&D 5e</accent>");
      // The hero speaks of the whole game, not the builder alone (FR-public-site — Hero, 2026-12-10).
      expect(messages.public.hero.builderTitle).not.toMatch(/fiche|sheet|hoja/i);
      expect(messages.public.hero.builderSubtitle).toMatch(/initiative|iniciativa/i);
      // Plain sentences: no semicolon in the public copy (FR-public-site, 2026-12-10).
      expect(JSON.stringify(messages.public)).not.toContain(";");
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
    for (const map of [TONE_FILL]) {
      expect(Object.values(map).join(" ")).not.toMatch(/#|rgb|\[/);
    }
  });
});
