import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import type { BreadcrumbStep } from "@/lib/characterBuilder/builderNavigation";

/**
 * Mobile breadcrumb toggle: the current step name (as in the menu it opens) with « Étape n sur N » under it.
 * @see FR-ruleset-character-builder — Web builder UI (Accessibility: mobile toggle), docs/design.md §5.3.10
 */

const step = (label: string, state: BreadcrumbStep["state"]): BreadcrumbStep => ({
  key: label.toLowerCase(),
  label,
  state,
  reachable: state !== "unvisited",
  errorCount: 0,
});

const render = (steps: BreadcrumbStep[]) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <BuilderBreadcrumb
        steps={steps}
        onSelect={() => undefined}
      />
    </NextIntlClientProvider>,
  );

/** Markup of the mobile toggle (the button controlling the list). */
const toggle = (html: string) => {
  const start = html.indexOf("<button");
  return html.slice(start, html.indexOf("</button>", start));
};

/** Visible text of some markup, `sr-only` parts removed. */
const visibleText = (html: string) => html.replace(/<span class="sr-only">[^<]*<\/span>/g, "").replace(/<[^>]+>/g, "");

describe("builder breadcrumb mobile toggle — FR-ruleset-character-builder (Accessibility)", () => {
  const steps = [step("Choix", "complete"), step("Équipement", "current"), step("Sorts", "unvisited")];

  it("nominal: the toggle shows the current step name, then « Étape 2 sur 3 » smaller under it", () => {
    const button = toggle(render(steps));

    expect(visibleText(button)).toBe("ÉquipementÉtape 2 sur 3");
    expect(button).toContain('<span class="text-xs font-normal text-muted-foreground">Étape 2 sur 3</span>');
    expect(button).toContain('aria-expanded="false"');
    // Read « Équipement, Étape 2 sur 3, Afficher les étapes ».
    expect(button.replace(/<[^>]+>/g, "")).toBe("Équipement, Étape 2 sur 3, Afficher les étapes");
  });

  it("edge: a long or repeated page name stays on one line, cut with « … »", () => {
    const button = toggle(render([step("Choix", "complete"), step("Niveau 3 · Nouvelles aptitudes", "current")]));

    expect(button).toContain('<span class="w-full truncate font-semibold text-white">Niveau 3 · Nouvelles aptitudes');
    expect(button).toContain("Étape 2 sur 2");
  });

  it("failure guard: the toggle is mobile only, the desktop keeps the full list with every step", () => {
    const html = render(steps);

    expect(toggle(html)).toContain("md:hidden");
    expect(html).toContain("md:flex");
    expect(html.match(/<li/g)).toHaveLength(3);
  });
});
