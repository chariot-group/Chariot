import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import { BuilderCard, BuilderFieldFrame } from "@/components/characterBuilder/BuilderCard";
import { BuilderResetButton } from "@/components/characterBuilder/BuilderResetButton";
import { optionCardStateClass } from "@/components/characterBuilder/fields/optionCardState";
import type { BreadcrumbStep } from "@/lib/characterBuilder/builderNavigation";

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );

const step = (key: string, state: BreadcrumbStep["state"], reachable = true): BreadcrumbStep => ({
  key,
  label: key,
  state,
  reachable,
  errorCount: state === "error" ? 1 : 0,
});

/** The button of a breadcrumb step, by its label. */
const stepButton = (html: string, label: string) => {
  const end = html.indexOf(`${label}</span>`);
  const start = html.lastIndexOf("<button", end);
  return html.slice(start, html.indexOf(">", start) + 1);
};

describe("character builder design system — docs/design.md §5.3.10 (FR-ruleset-character-builder Layout)", () => {
  it("nominal: a builder card is the sheet section card (Card primitive, accent h3 heading, subtitle, aside)", () => {
    const html = render(
      <BuilderCard
        headingId="card-title"
        title="Langues"
        subtitle="via Nain · choisis 2"
        aside={<span>0 / 2</span>}
        describedBy="card-help">
        <p>contenu</p>
      </BuilderCard>,
    );

    expect(html).toMatch(/^<div data-slot="card" class="[^"]*rounded-\[24px\][^"]*@container[^"]*p-4 md:px-6"/);
    expect(html).toContain('role="region" aria-labelledby="card-title" aria-describedby="card-help"');
    expect(html).toContain(
      '<h3 id="card-title" class="text-xl sm:text-2xl font-semibold text-primary-light">Langues</h3>',
    );
    expect(html).toContain('<p class="text-sm text-muted-foreground">via Nain · choisis 2</p>');
    expect(html).toContain("0 / 2");
    // No local frame on top of the card primitive.
    expect(html).not.toContain("border-input");
    expect(html).not.toContain("rounded-[15px]");
  });

  it("edge: the current step uses the selected-row gray, never a violet fill; an unreachable step stays readable", () => {
    const html = render(
      <BuilderBreadcrumb
        steps={[step("Race", "complete"), step("Classe", "current"), step("Niveau", "unvisited", false)]}
        onSelect={() => undefined}
      />,
    );

    const current = stepButton(html, "Classe");
    expect(current).toContain('data-slot="button"');
    expect(current).toContain('aria-current="step"');
    expect(current).toContain("bg-white/15");
    expect(current).not.toContain("bg-primary");
    const unvisited = stepButton(html, "Niveau");
    expect(unvisited).toContain("disabled");
    expect(unvisited).toContain("disabled:opacity-100");
    // Mobile « Étape n sur N » toggle is the secondary button.
    expect(html).toMatch(/<button[^>]*data-variant="secondary"[^>]*aria-expanded="false"/);
  });

  it("failure guard: an inert reset stays a focusable ghost button (aria-disabled, never disabled)", () => {
    const html = render(
      <BuilderResetButton
        title="Langues"
        canReset={false}
        onReset={() => undefined}
      />,
    );

    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toMatch(/<button[^>]* disabled=""/);
    expect(html).not.toContain("rounded-md");
  });
});

describe("builder reset and option columns — FR-ruleset-character-builder (Layout)", () => {
  it("nominal: « Réinitialiser » is a plain ghost button, no color override", () => {
    const html = render(
      <BuilderResetButton
        title="Langues"
        canReset
        onReset={() => undefined}
      />,
    );
    expect(html).toContain('data-variant="ghost"');
    expect(html).not.toContain("text-muted-foreground");
    expect(html).not.toContain('aria-disabled="true"');
  });
});

describe("option card states — docs/design.md §5.3.10 (FR-ruleset-character-builder Layout)", () => {
  it("nominal: a card not chosen only tints its background on hover, the border never changes", () => {
    const classes = optionCardStateClass({ checked: false });
    expect(classes).toBe("hover:bg-gray");
    expect(classes).not.toContain("hover:border");
  });

  it("edge: a chosen card keeps its violet on hover, never back to the hover gray", () => {
    const classes = optionCardStateClass({ checked: true });
    expect(classes).toContain("border-primary-light bg-primary/15");
    expect(classes).toContain("hover:bg-primary/20");
    expect(classes).not.toContain("hover:bg-gray");
    expect(classes).not.toContain("hover:border");
  });

  it("failure guard: a disabled card gives no hover feedback, a locked chosen one stays violet", () => {
    expect(optionCardStateClass({ checked: false, disabled: true })).toBe("opacity-60");
    const locked = optionCardStateClass({ checked: true, disabled: true });
    expect(locked).toContain("border-primary-light bg-primary/15");
    expect(locked).not.toContain("hover:");
  });
});

describe("card header aside alignment — docs/design.md §5.3.10 (FR-ruleset-character-builder Layout)", () => {
  /** Wrapper of the aside: the element right before the given aside content. */
  const asideWrapper = (html: string, marker: string) => {
    const start = html.lastIndexOf("<div", html.indexOf(marker));
    return html.slice(start, html.indexOf(">", start) + 1);
  };

  it("nominal: a card aside sits in a box one h3 line high, centered on the heading line", () => {
    const html = render(
      <BuilderCard
        headingId="card"
        title="Langues"
        subtitle="via Nain · choisis 2"
        aside={<span data-marker="aside">0 / 2</span>}>
        <p>contenu</p>
      </BuilderCard>,
    );

    const wrapper = asideWrapper(html, 'data-marker="aside"');
    expect(wrapper).toContain("h-7");
    expect(wrapper).toContain("sm:h-8");
    expect(wrapper).toContain("items-center");
    // The heading line keeps the aside at its top: centered on the title, never on title + subtitle.
    expect(html).toContain("items-start justify-between");
  });

  it("edge: an embedded field aside sits in a box one h4 line high", () => {
    const html = render(
      <BuilderFieldFrame
        embedded
        headingId="field"
        title="Classes et niveaux"
        aside={<span data-marker="aside">Réinitialiser</span>}>
        <p>contenu</p>
      </BuilderFieldFrame>,
    );

    const wrapper = asideWrapper(html, 'data-marker="aside"');
    expect(wrapper).toContain("h-5");
    expect(wrapper).toContain("items-center");
    expect(html).toContain('<h4 id="field" class="text-sm font-medium text-white">');
  });

  it("failure guard: without aside, no empty aside box is rendered", () => {
    const card = render(
      <BuilderCard
        headingId="card"
        title="Langues">
        <p>contenu</p>
      </BuilderCard>,
    );
    const section = render(
      <BuilderFieldFrame
        embedded
        headingId="field"
        title="Nom">
        <p>contenu</p>
      </BuilderFieldFrame>,
    );

    expect(card).not.toContain("sm:h-8");
    expect(section).not.toContain("h-5 shrink-0");
  });
});
