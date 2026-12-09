import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";

const builderState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/hooks/useCharacterBuilder", () => ({ useCharacterBuilder: () => builderState.current }));
// The page fields pull the Codex client (env-bound); the frame only is tested here.
vi.mock("@/components/characterBuilder/BuilderPageFields", () => ({ BuilderPageFields: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import CharacterBuilderView from "@/components/characterBuilder/CharacterBuilderView";

const render = (status: string, extra: Record<string, unknown> = {}) => {
  builderState.current = {
    status,
    evaluation: null,
    currentPage: null,
    breadcrumb: [],
    blockingPages: [],
    pageChanges: { added: [], removed: [] },
    rulesets: [],
    ruleset: null,
    locale: "fr",
    retry: vi.fn(),
    ...extra,
  };
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <CharacterBuilderView
        scope="test"
        formPath="/characters/new?fromBuilder=1"
        cancelPath="/characters"
        manualFormPath="/characters/new"
      />
    </NextIntlClientProvider>,
  );
};

/** Class attributes holding `marker`. */
const classesWith = (html: string, marker: string) =>
  [...html.matchAll(/class="([^"]*)"/g)].map((match) => match[1]).filter((value) => value.includes(marker));

describe("CharacterBuilderView layout — docs/design.md §5.3.10 (FR-ruleset-character-builder Layout)", () => {
  it("nominal: the content sits in a centered column capped at the wide page width (max-w-[1520px]), left-aligned, inside a full-width scroll area", () => {
    const html = render("loading");

    const columns = classesWith(html, "max-w-[1520px]");
    expect(columns).toHaveLength(1);
    expect(columns[0]).toContain("mx-auto");
    expect(columns[0]).toContain("w-full");
    expect(columns[0]).not.toMatch(/text-center|items-center/);
    // The scroll area keeps the full width (scrollbar at the edge of main), the column is inside it.
    const scroll = classesWith(html, "overflow-y-auto")[0];
    expect(scroll).not.toContain("max-w-[1520px]");
    expect(html.indexOf("overflow-y-auto")).toBeLessThan(html.indexOf("max-w-[1520px]"));
  });

  it("edge: the title stays inside the capped column on every state (empty state)", () => {
    const html = render("empty");

    const column = html.indexOf("max-w-[1520px]");
    expect(column).toBeGreaterThan(-1);
    expect(html.indexOf("<h1")).toBeGreaterThan(column);
  });

  it("failure guard: without footer actions (error state) no footer bar is rendered", () => {
    const html = render("error");

    expect(html).toContain('role="alert"');
    expect(html).not.toContain("<footer");
    expect(classesWith(html, "max-w-[1520px]")).toHaveLength(1);
  });

  describe("level-up summary footer — FR-character-level-up-draft (Builder in level-up mode)", () => {
    const pages = [
      { key: "level-up:5", title: "Niveau 5", fields: [] },
      { key: "summary", title: "Récapitulatif", fields: [] },
    ];
    const ready = (currentPage: (typeof pages)[number], isLevelUp = true) =>
      render("ready", {
        evaluation: { pages, issues: [] },
        currentPage,
        answers: {},
        isLevelUp,
        targetLevel: isLevelUp ? 5 : null,
        levelUpFromSheet: false,
        levelUpIgnored: [],
      });
    const footer = (html: string) => html.slice(html.indexOf("<footer"));

    it("nominal: on a phone the four actions stay on one line, only « Valider le niveau » keeps a visible label", () => {
      const html = footer(ready(pages[1]));

      expect(classesWith(html, "grid-cols-2")).toHaveLength(0);
      // Cancel, Previous and Save draft: square icon-only buttons below `sm`, labels kept as accessible names.
      expect(classesWith(html, "max-sm:w-9")).toHaveLength(3);
      for (const label of ["Annuler", "Précédent", "Enregistrer le brouillon"])
        expect(html).toMatch(new RegExp(`<span class="[^"]*max-sm:sr-only[^"]*">${label}</span>`));
      expect(html).toContain('<span class="truncate">Valider le niveau 5</span>');
      const order = ["Annuler", "Précédent", "Enregistrer le brouillon", "Valider le niveau 5"].map((label) =>
        html.indexOf(label),
      );
      expect(order.every((index) => index > -1)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
    });

    it("edge: the icons stand for the hidden labels (cross, arrow, draft, check)", () => {
      const html = footer(ready(pages[1]));

      for (const icon of ["lucide-x", "lucide-arrow-left", "lucide-file-pen", "lucide-check"])
        expect(html).toContain(icon);
    });

    it("guard: a level-up page with « Suivant » and the creation summary keep their visible labels", () => {
      for (const html of [footer(ready(pages[0])), footer(ready(pages[1], false))]) {
        expect(html).not.toContain("max-sm:sr-only");
        expect(classesWith(html, "max-sm:w-9")).toHaveLength(0);
      }
    });
  });
});
