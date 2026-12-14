import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroSection } from "@/components/public/home/HeroSection";
import { PersonaSection } from "@/components/public/home/PersonaSection";
import { FeaturesSection } from "@/components/public/home/FeaturesSection";
import { CredibilityStrip } from "@/components/public/home/CredibilityStrip";
import { FaqSection } from "@/components/public/home/FaqSection";
import { FinalCtaSection } from "@/components/public/home/FinalCtaSection";
import { LatestReleaseSection } from "@/components/public/home/LatestReleaseSection";
import { PacksSection } from "@/components/public/home/PacksSection";
import { HowWheelsSection } from "@/components/public/home/HowWheelsSection";
import { PUBLIC_CONTAINER_CLASS } from "@/components/public/layout/publicContainer";
import { SectionAccent, TONE_FILL, TONE_ON_FILL } from "@/components/public/home/publicTones";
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
    // The violet tab keeps white text: black on violet is 3.6:1 in dark (2026-12-11).
    expect(features).toMatch(
      /aria-selected="true"[^>]*data-tone="violet"[^>]*class="[^"]*bg-primary text-primary-foreground/,
    );
    expect(features).not.toContain('data-testid="feature-dot"');
    expect(features).not.toContain('data-testid="feature-number"');
    // No icon tile anywhere in the section (design.md §2.5, 2026-12-10).
    expect(features).not.toMatch(/bg-(primary|blue|green|red|pink|yellow)\/15/);
    expect(features).not.toContain('<svg class="lucide lucide-check');
  });

  it("edge: text on a tone fill stays readable — white on violet, on-accent on the domain colors", () => {
    expect(TONE_ON_FILL.violet).toBe("text-primary-foreground");
    for (const tone of ["blue", "green", "red", "pink", "yellow"] as const) {
      expect(TONE_ON_FILL[tone]).toBe("text-on-accent");
    }
  });

  it("guard: the selected violet tab never carries black on-accent text", () => {
    const features = render(<FeaturesSection />);
    const violet = features.match(/<button[^>]*data-tone="violet"[^>]*>/)?.[0] ?? "";
    expect(violet).toContain('aria-selected="true"');
    expect(violet).not.toContain("text-on-accent");
  });

  it("edge: the GM / Player switch keeps its icon colors whether selected or not, in the features tab pill", () => {
    const html = render(<PersonaSection />);
    const tabs = [...html.matchAll(/<button[^>]*role="tab"[\s\S]*?<\/button>/g)].map((match) => match[0]);
    expect(tabs).toHaveLength(2);
    const [gm, player] = tabs;
    expect(gm).toContain('aria-selected="true"');
    expect(player).toContain('aria-selected="false"');
    // Selected or not, each icon keeps its tone (GM yellow, Player violet, 2026-12-11).
    expect(gm).toMatch(/<svg[^>]*text-yellow/);
    expect(player).toMatch(/<svg[^>]*text-primary-light/);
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

  it("guard: Chariot surfaces — borderless sections and cards, cards one step above their section (2026-12-11)", () => {
    const sections = [
      <CredibilityStrip key="c" />,
      <FeaturesSection key="f" />,
      <HowWheelsSection key="h" />,
      <FaqSection key="q" />,
    ];
    for (const section of sections) {
      const html = render(section);
      // No thin translucent gray border nor translucent card surface anywhere.
      expect(html).not.toMatch(/border-white\/|bg-card\/\d/);
      // Tinted sections are opaque `bg-card`, without border: only the surface tells them apart.
      expect(html).toMatch(/<section[^>]*class="[^"]*bg-card/);
      expect(html).not.toMatch(/<section[^>]*class="[^"]*border/);
    }
    // Cards on a card section use the next surface, without border.
    const features = render(<FeaturesSection />);
    const points = features.match(/data-testid="feature-points"[\s\S]*?<\/ul>/)?.[0] ?? "";
    expect(points).toContain("rounded-[24px]");
    expect(points).toContain("bg-gray-middle-light");
    expect(points).not.toMatch(/\bborder\b/);
    // The FAQ sits on `card`: its contact card is one step above, on `gray-middle-light`.
    expect(render(<FaqSection />)).toMatch(/data-slot="card"[^>]*bg-gray-middle-light/);
  });

  it("nominal: every home section shares one container, so their left edges line up (2026-12-11)", () => {
    expect(PUBLIC_CONTAINER_CLASS).toBe("max-w-7xl mx-auto px-4 sm:px-6 md:px-8");
    const sections = [HeroSection, CredibilityStrip, FeaturesSection, PersonaSection, HowWheelsSection, FaqSection];
    for (const Section of sections) {
      const html = render(<Section />);
      expect(html).toContain(PUBLIC_CONTAINER_CLASS);
      expect(html).not.toMatch(/max-w-6xl mx-auto/);
    }
  });

  it("edge: only the hero and « Payez uniquement lorsque vous jouez » keep a centered title", () => {
    expect(render(<HeroSection />)).toMatch(/<div class="[^"]*items-center[^"]*text-center/);
    expect(render(<HowWheelsSection />)).toMatch(/<h2[^>]*class="[^"]*text-center/);
    for (const html of [render(<FeaturesSection />), render(<PersonaSection />), render(<FaqSection />)]) {
      expect(html).not.toMatch(/<h2[^>]*class="[^"]*text-center/);
    }
  });

  it("guard: left-aligned sections carry no centering on their content, at any width", () => {
    for (const html of [render(<CredibilityStrip />), render(<FaqSection />)]) {
      expect(html).not.toMatch(/justify-center|text-center/);
    }
    // No « centered on mobile, left from md » variant left behind.
    expect(render(<PersonaSection />)).not.toMatch(/justify-center md:justify-start|text-center/);
  });

  it("nominal: « Payez uniquement lorsque vous jouez » shows its three cards without step numbers (2026-12-11)", () => {
    const html = render(<HowWheelsSection />);
    expect(html.match(/<h3/g)).toHaveLength(3);
    // The former numbered blue discs are gone: these cards are not steps.
    expect(html).not.toMatch(/rounded-full bg-blue/);
    expect(html).not.toMatch(/>\s*[123]\s*</);
  });

  it("guard: color is decoration only — accents are hidden from assistive tech and every tone maps to a token", () => {
    const html = renderToStaticMarkup(<SectionAccent tone="yellow" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("bg-yellow");
    for (const map of [TONE_FILL, TONE_ON_FILL]) {
      expect(Object.values(map).join(" ")).not.toMatch(/#|rgb|\[/);
    }
  });
});

describe("public home end of page (FR-public-site — Home page, sections 6 to 8, 2026-12-11)", () => {
  const sectionSurface = (html: string) => html.match(/<section[^>]*class="[^"]*\b(bg-background|bg-card)\b/)?.[1];

  it("nominal: pricing joins « Payez uniquement lorsque vous jouez » on `card`, its cards one step above", () => {
    const html = render(<PacksSection onCheckout={() => {}} />);
    expect(sectionSurface(html)).toBe("bg-card");
    expect(sectionSurface(render(<HowWheelsSection />))).toBe("bg-card");
    expect(html).toMatch(/rounded-\[24px\] text-card-foreground shadow-sm bg-gray-middle-light/);
  });

  it("nominal: the last sections alternate their surface, the final call to action standing apart from the footer", () => {
    expect(sectionSurface(render(<LatestReleaseSection locale="fr" />))).toBe("bg-background");
    expect(sectionSurface(render(<FaqSection />))).toBe("bg-card");
    // Never the footer surface (`bg-card`): the last section must not read as part of the footer.
    expect(sectionSurface(render(<FinalCtaSection />))).toBe("bg-background");
  });

  it("nominal: the final call to action sits on its section without card, a few title words in violet, with both buttons", () => {
    const html = render(<FinalCtaSection />);
    expect(html).not.toContain('data-slot="card"');
    expect(html).toContain('<span class="text-primary-light">prochain personnage</span>');
    expect(html).not.toContain("&lt;accent&gt;");
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('data-variant="secondary"');
    expect(html).toContain(PUBLIC_CONTAINER_CLASS);
  });

  it("edge: every locale highlights its accent words in the final call to action title", () => {
    for (const messages of [fr, en, es]) {
      expect(messages.public.finalCta.builderTitle).toMatch(/^[^<]*<accent>[^<]+<\/accent>[^<]*$/);
    }
  });

  it("edge: the release notes viewer follows its background section, its note card one step above (card)", () => {
    const html = render(<LatestReleaseSection locale="fr" />);
    expect(html).toMatch(/aria-current="true"[^>]*class="[^"]*bg-card/);
    expect(html).toMatch(/rounded-\[24px\] text-card-foreground shadow-sm bg-card/);
    expect(html).not.toContain("bg-gray-middle-light");
  });

  it("edge: the open FAQ question carries the section tone on its chevron and bar, the contact icon too", () => {
    const html = render(<FaqSection />);
    expect(html).toContain("data-[state=open]:before:bg-green");
    expect(html).toContain("[&amp;[data-state=open]&gt;svg]:text-green");
    expect(html).toMatch(/<svg[^>]*lucide-send[^>]*text-green/);
    // Color is decoration: question text stays neutral.
    expect(html).not.toMatch(/data-slot="accordion-trigger"[^>]*class="[^"]*(?<!svg\]:)text-green/);
  });

  it("guard: no violet fill, dark gradient nor translucent white text in the final call to action", () => {
    const html = render(<FinalCtaSection />);
    expect(html).not.toMatch(/bg-primary[\s"]|bg-linear-to|from-background|text-white\/\d/);
  });
});
