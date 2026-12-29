import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

// The Codex search dialog (closed here) and its health check need the Codex service; markup only is tested.
vi.mock("@/components/character/tabContents/magic/CodexSpellSearchDialog", () => ({ default: () => null }));
const codexHealth = vi.hoisted(() => ({ isAvailable: true, isChecking: false }));
vi.mock("@/hooks/useCodexHealth", () => ({ useCodexHealth: () => codexHealth }));
// A closed Radix Select renders neither its items nor its value on the server: this stand-in renders the trigger
// (with its props) and every item, so the options of the Chariot Select can be checked in the markup.
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: { children: React.ReactNode; value?: string }) => (
    <div
      data-testid="chariot-select"
      data-value={value}>
      {children}
    </div>
  ),
  SelectTrigger: ({ children, ...props }: React.ComponentProps<"button">) => (
    <button
      type="button"
      role="combobox"
      aria-expanded={false}
      aria-controls="chariot-select-content"
      {...props}>
      {children}
    </button>
  ),
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <div role="listbox">{children}</div>,
  SelectItem: ({ children, value }: { children: React.ReactNode; value: string }) => (
    <div
      role="option"
      aria-selected={false}
      data-value={value}>
      {children}
    </div>
  ),
}));
import messages from "@/../messages/fr.json";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import { BuilderFieldMessages } from "@/components/characterBuilder/BuilderFieldMessages";
import { BuilderPageFields } from "@/components/characterBuilder/BuilderPageFields";
import { buildBreadcrumb } from "@/lib/characterBuilder/builderNavigation";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";
import { fixtureEntries, fixtureRuleset } from "@/lib/__tests__/rulesetEngineFixture";

/**
 * Accessible markup of the builder (breadcrumb, field groups, errors).
 * @see FR-ruleset-character-builder — Web builder UI (Accessibility)
 */

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );

const evaluate = (answers: BuilderAnswers) =>
  evaluateBuilder({
    ruleset: fixtureRuleset,
    entries: fixtureEntries,
    answers,
    context: { mode: "creation", locale: "fr" },
  });

const renderPage = (answers: BuilderAnswers, key: string) => {
  const evaluation = evaluate(answers);
  const page = evaluation.pages.find((candidate) => candidate.key === key)!;
  return render(
    <BuilderPageFields
      page={page}
      evaluation={evaluation}
      answers={answers}
      onAnswersChange={() => undefined}
      entryLabel={(entryKey) => entryKey}
      onGoToPage={() => undefined}
    />,
  );
};

describe("character builder markup — FR-ruleset-character-builder (Accessibility)", () => {
  it("nominal: the breadcrumb is a nav with an ordered list and the current step", () => {
    const evaluation = evaluate({ race: "dwarf", targetLevel: 2 });
    const html = render(
      <BuilderBreadcrumb
        steps={buildBreadcrumb(evaluation, "class", ["race", "class"])}
        onSelect={() => undefined}
      />,
    );

    expect(html).toContain('<nav aria-label="Étapes de création"');
    expect(html).toContain("<ol");
    expect(html).toContain('aria-current="step"');
    expect(html).toContain("Étape 2 sur 5");
    expect(html).toContain("(en cours)");
    expect(html).toContain("(à venir)");
    // Pages not reached yet cannot be skipped to.
    expect(html.match(/disabled=""/g)).toHaveLength(3);
  });

  it("edge: clickable steps show a pointer cursor, unreachable ones a not-allowed cursor", () => {
    const evaluation = evaluate({ race: "dwarf", targetLevel: 2 });
    const html = render(
      <BuilderBreadcrumb
        steps={buildBreadcrumb(evaluation, "class", ["race", "class"])}
        onSelect={() => undefined}
      />,
    );
    const stepButtons = html.match(/<button[^>]*data-slot="button"[^>]*>/g) ?? [];

    expect(stepButtons.length).toBeGreaterThan(1);
    for (const button of stepButtons) {
      expect(button).toContain("cursor-pointer");
    }
    expect(html).toContain("disabled:cursor-not-allowed");
  });

  it("nominal: each field and each grant is a card with an accent heading labelling its radio group", () => {
    const html = renderPage({ race: "dwarf", raceChoices: { "dwarf-subrace": ["hill-dwarf"] } }, "race");

    // Sheet section card (docs/design.md §5.3.10): Card primitive, region named by its accent heading.
    expect(html).toMatch(/<div data-slot="card"[^>]*role="region"[^>]*aria-labelledby="builder-race-race-title"/);
    expect(html).toMatch(
      /<h3 id="builder-race-race-title" class="[^"]*text-xl[^"]*sm:text-2xl[^"]*text-primary-light"/,
    );
    expect(html).toContain('role="radiogroup" aria-labelledby="builder-race-race-title"');
    expect(html).toContain('type="radio"');
    expect(html).toContain("via Nain des collines");
    expect(html).toContain('aria-label="0 choix sur 1 suggérés"');
    // The whole option card is the click target (stretched label).
    expect(html).toContain("after:absolute after:inset-0");
    // The card ring follows the option control only, not the « Details » toggle inside it.
    expect(html).toContain("has-[input:focus-visible]:ring-2");
    expect(html).not.toContain("has-[:focus-visible]:ring-2");
    // The page is not a region: only its cards are (unique region names).
    expect(html).not.toContain('aria-labelledby="builder-page-title"');
    // No visual asterisk, the requirement is for screen readers.
    expect(html).not.toContain(">*<");
  });

  it("edge: the ability allocation offers the methods, and the computed value shows its suggestion", () => {
    const html = renderPage(
      { abilityScores: { method: "standardArray", scores: { strength: 15 } }, strengthTotal: 16 },
      "abilities",
    );

    expect(html).toContain("Tableau standard");
    expect(html).toContain("Place chacune de ces valeurs une seule fois : 15, 14, 13.");
    expect(html).toContain('aria-label="Base de strength"');
    expect(html).toContain("Suggestion : 15");
    // The reset is a link under the field, not a button next to it.
    expect(html).toContain('><span class="truncate">Revenir à la suggestion</span></button>');
  });

  it("failure: a missing required choice is an error linked to its field, with an icon and a text", () => {
    const html = renderPage({}, "race");

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="builder-race-race-messages"');
    expect(html).toContain('id="builder-race-race-messages"');
    expect(html).toContain("Ce choix est obligatoire.");
    expect(html).toMatch(/<span class="sr-only"> \((<!-- -->)?obligatoire(<!-- -->)?\)<\/span>/);
    expect(html).toContain("text-destructive");
  });
});

describe("character builder spells markup — FR-ruleset-character-builder (Spells, lot B)", () => {
  const spellRuleset = {
    key: "spells",
    version: 1,
    flow: {
      steps: [
        {
          id: "spells",
          order: 1,
          title: { en: "Spells" },
          breadcrumb: { en: "Spells" },
          modes: ["creation" as const],
          fields: [
            {
              id: "cantrips",
              type: "spellSelect" as const,
              label: { en: "Cantrips", fr: "Sorts mineurs" },
              count: 2,
              spellFilter: { className: "wizard", minLevel: 0, maxLevel: 0 },
            },
          ],
        },
      ],
    },
  };
  const renderSpells = (answers: BuilderAnswers) => {
    const evaluation = evaluateBuilder({
      ruleset: spellRuleset,
      entries: [{ type: "class", key: "wizard", label: { en: "Wizard", fr: "Magicien" } }],
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    return render(
      <BuilderPageFields
        page={evaluation.pages[0]}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(key) => (key === "wizard" ? "Magicien" : key)}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: chosen spells are listed with their source, level and counter", () => {
    const html = renderSpells({ cantrips: [{ source: "codex", name: "Fire Bolt", level: 0 }] });

    // The add buttons come before the list of chosen spells.
    expect(html.indexOf("Ajouter à la main")).toBeLessThan(html.indexOf("Fire Bolt"));
    expect(html).toContain("Sorts mineurs");
    expect(html).toContain('aria-label="1 choix sur 2 suggérés"');
    expect(html).toContain("Magicien · Sort mineur");
    expect(html).toContain("Fire Bolt");
    // The builder never says « Codex »: the community library keeps the name of the create dialog.
    expect(html).toContain("Librairie communautaire");
    expect(html).not.toContain("Codex");
    expect(html).toContain('aria-label="Retirer Fire Bolt"');
    // Magic tab row (docs/design.md §5.3.7): plain row, never a card, level and source as pills.
    const row = html.slice(
      html.lastIndexOf("<li", html.indexOf("Fire Bolt")),
      html.indexOf("</li>", html.indexOf("Fire Bolt")),
    );
    expect(row).toContain("border-b border-border");
    expect(row).not.toMatch(/border-input|bg-gray-middle-light px-3/);
    expect(row.match(/rounded-full bg-gray-middle-light/g)).toHaveLength(2);
    expect(html).toContain("Librairie communautaire</span></button>");
    expect(html).toContain("Ajouter à la main");
  });

  it("edge: a manual spell can be edited, a spell outside the levels is flagged", () => {
    const html = renderSpells({ cantrips: [{ source: "manual", name: "Shield", level: 1 }] });

    expect(html).toContain('aria-label="Modifier Shield"');
    expect(html).toContain("Manuel");
    expect(html).toContain("Ce sort sort des niveaux proposés pour ce choix.");
    // The warning is not conveyed by color only.
    expect(html).toMatch(/lucide-triangle-alert[\s\S]*Ce sort sort des niveaux/);
  });

  it("failure: Codex down keeps the search focusable but unavailable, explained by a tooltip, manual first", () => {
    codexHealth.isAvailable = false;
    const html = renderSpells({});
    codexHealth.isAvailable = true;

    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-describedby="[^"]*-codex-unavailable"/);
    // The explanation is the accessible description (and tooltip), not a visible text below.
    expect(html).toMatch(/<span id="[^"]*-codex-unavailable" class="sr-only">La librairie communautaire/);
    // Same order as with the Codex: search first, then manual entry (the main action).
    expect(html.indexOf("Librairie communautaire</span></button>")).toBeLessThan(html.indexOf("Ajouter à la main"));
  });

  it("failure: without spell the field says so and warns about the count", () => {
    const html = renderSpells({});

    expect(html).toContain("Aucun sort choisi.");
    expect(html).toContain("Encore 2 à choisir (2 au total).");
  });
});

describe("character builder point buy — costs shown (FR-ruleset-character-builder)", () => {
  it("nominal: point buy is a − / + stepper with the next point cost and a budget gauge, methods are radios", () => {
    const html = renderPage({ abilityScores: { method: "pointBuy", scores: { strength: 13 } } }, "abilities");

    expect(html).toContain('role="radiogroup" aria-label="Méthode de répartition"');
    expect(html).toMatch(/<input[^>]*id="[^"]*-method-pointBuy"[^>]*checked=""/);
    expect(html).toContain("Méthode de répartition");
    expect(html).toContain("5 / 10 points dépensés · 5 restants");
    expect(html).toContain('aria-valuenow="5"');
    expect(html).toContain('aria-label="Augmenter strength"');
    expect(html).toContain("+1 : 2 pts");
    expect(html).toContain("coût 5 pts");
    expect(html).toContain("Coût de chaque valeur : 8 = 0, 13 = 5, 14 = 7, 15 = 9.");
  });

  it("edge: + is disabled when the remaining points cannot pay the next step", () => {
    const html = renderPage(
      { abilityScores: { method: "pointBuy", scores: { strength: 14, constitution: 8, wisdom: 8 } } },
      "abilities",
    );

    // 7 points spent out of 10: 15 costs 2 more, affordable. With wisdom at 13 too (12 spent), it is not.
    expect(html).toMatch(/<button[^>]*aria-label="Augmenter strength"(?![^>]*disabled)/);
    const tight = renderPage(
      { abilityScores: { method: "pointBuy", scores: { strength: 14, constitution: 8, wisdom: 13 } } },
      "abilities",
    );
    expect(tight).toMatch(
      /<button[^>]*disabled=""[^>]*aria-label="Augmenter strength"|<button[^>]*aria-label="Augmenter strength"[^>]*disabled=""/,
    );
  });

  it("edge: in standard array the value chips show what is placed", () => {
    const html = renderPage({ abilityScores: { method: "standardArray", scores: { strength: 15 } } }, "abilities");

    expect(html).toMatch(/line-through">15<\/span><span[^>]*>· strength<\/span>/);
    expect(html).toContain('14</span><span class="sr-only"> (libre)');
  });

  it("nominal: each standard-array score is a Chariot Select (no native select), named by its ability", () => {
    const html = renderPage({ abilityScores: { method: "standardArray", scores: { strength: 13 } } }, "abilities");

    expect(html).not.toContain("<select");
    expect(html).toMatch(/<button[^>]*role="combobox"[^>]*id="[^"]*-strength"/);
    expect(html).toContain('data-testid="chariot-select" data-value="13"');
  });

  it("edge: an empty score selects the « — » item, which clears it", () => {
    const html = renderPage({ abilityScores: { method: "standardArray", scores: { strength: 15 } } }, "abilities");

    expect(html).toContain('data-value="none"');
    expect(html).toMatch(/<div role="option" aria-selected="false" data-value="none">—<\/div>/);
    // A standard-array value already placed is not offered again to another ability.
    const constitution = html.slice(html.indexOf('id="builder-abilities-abilityScores-constitution"'));
    const constitutionOptions = constitution.slice(0, constitution.indexOf('data-testid="chariot-select"'));
    expect(constitutionOptions).toContain('data-value="14"');
    expect(constitutionOptions).not.toContain('data-value="15"');
  });
});

describe("character builder ability table — FR-ruleset-character-builder (Fields: abilityAllocation)", () => {
  it("edge: config.totals shows base, bonus and total on one row and hides the separate total field", () => {
    const ruleset = {
      ...fixtureRuleset,
      flow: {
        steps: fixtureRuleset.flow.steps.map((step) =>
          step.id !== "abilities"
            ? step
            : {
                ...step,
                fields: step.fields.map((field) =>
                  field.type === "abilityAllocation"
                    ? { ...field, config: { ...field.config, totals: { strength: "strengthTotal" } } }
                    : field,
                ),
              },
        ),
      },
    };
    const answers = { race: "elf", abilityScores: { method: "standardArray", scores: { strength: 15 } } };
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    const html = render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === "abilities")!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(key) => key}
        onGoToPage={() => undefined}
      />,
    );

    expect(html).toContain('<th scope="col"');
    // The ability name is followed by its sheet help (FR-character-field-help).
    expect(html).toMatch(
      /<th scope="row"[^>]*>.*?<span[^>]*>strength<\/span>(?:<button[^>]*data-slot="field-help"[\s\S]*?<\/button>)?<\/span><\/th>.*?\+1<\/td>.*?>16<\/td>/,
    );
    expect(html).not.toContain('for="builder-abilities-strengthTotal"');
  });
});

describe("character builder modifier column — FR-ruleset-character-builder (abilityAllocation, Modifier column)", () => {
  const renderAbilities = (abilityConfig: Record<string, unknown>, scores: Record<string, number>) => {
    const ruleset = {
      ...fixtureRuleset,
      formulas: [
        ...(fixtureRuleset.formulas ?? []),
        { id: "strengthMod", expression: { "/": [{ "-": [{ var: "strengthTotal" }, 10] }, 2] } },
      ],
      flow: {
        steps: fixtureRuleset.flow.steps.map((step) =>
          step.id !== "abilities"
            ? step
            : {
                ...step,
                fields: step.fields.map((field) =>
                  field.type === "abilityAllocation"
                    ? { ...field, config: { ...field.config, totals: { strength: "strengthTotal" }, ...abilityConfig } }
                    : field,
                ),
              },
        ),
      },
    };
    const answers = { race: "elf", abilityScores: { method: "standardArray", scores } };
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    return render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === "abilities")!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(key) => key}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: a « Modificateur » column shows the signed modifier of the total", () => {
    const html = renderAbilities({ modifiers: { strength: "strengthMod" } }, { strength: 15 });

    expect(html).toContain(">Modificateur</span>");
    // Short header on a phone, hidden from screen readers (the full name is read).
    expect(html).toContain('<span aria-hidden="true" class="sm:hidden">Mod.</span>');
    expect(html).toMatch(/>16<\/td><td[^>]*>\+3<\/td>/);
  });

  it("edge: an ability without base score shows « — » as modifier", () => {
    const html = renderAbilities({ modifiers: { strength: "strengthMod" } }, {});

    expect(html).toContain(">Modificateur</span>");
    expect(html).not.toContain(">+");
    expect(html).toMatch(/<td class="[^"]*text-center text-lg font-semibold text-white">—<\/td><\/tr>/);
  });

  it("failure guard: without config.modifiers the column is not shown", () => {
    const html = renderAbilities({}, { strength: 15 });

    expect(html).not.toContain("Modificateur");
    expect(html).not.toContain(">Mod.<");
  });

  it("nominal: the ability header reads « Carac. » on a phone, the full name for screen readers", () => {
    const html = renderAbilities({ modifiers: { strength: "strengthMod" } }, { strength: 15 });

    expect(html).toContain('<span aria-hidden="true" class="sm:hidden">Carac.</span>');
    expect(html).toContain('<span class="sr-only sm:not-sr-only">Caractéristique</span>');
  });

  it("edge: without config.modifiers the ability header keeps its short phone label", () => {
    const html = renderAbilities({}, { strength: 15 });

    expect(html).toContain('<span aria-hidden="true" class="sm:hidden">Carac.</span>');
    expect(html).toContain('<span class="sr-only sm:not-sr-only">Caractéristique</span>');
  });

  /** Opening tag of the header cell whose text ends with `text`. */
  const headerCell = (html: string, text: string) => {
    const end = html.indexOf(text);
    const start = html.lastIndexOf("<th", end);
    return html.slice(start, html.indexOf(">", start) + 1);
  };

  it("nominal (phone): each ability shows its sheet abbreviation, its full name kept for screen readers", () => {
    const html = renderAbilities({ modifiers: { strength: "strengthMod" } }, { strength: 15 });

    expect(html).toContain('<span aria-hidden="true" class="sm:hidden">FOR</span>');
    expect(html).toContain('<span class="sr-only sm:not-sr-only sm:block sm:truncate">strength</span>');
    expect(html).toContain('<span aria-hidden="true" class="sm:hidden">SAG</span>');
  });

  it("edge (phone): narrow name and value columns leave the base score about half the width, with or without modifiers", () => {
    for (const config of [{ modifiers: { strength: "strengthMod" } }, {}]) {
      const html = renderAbilities(config, { strength: 15 });
      expect(headerCell(html, "Caractéristique")).toContain("w-[15%]");
      expect(headerCell(html, "Total")).toContain("w-[13%]");
      // The base column has no fixed width: it takes what is left.
      expect(headerCell(html, "Base")).not.toMatch(/w-\[/);
    }
  });

  it("failure guard (from sm): full names and the desktop widths are unchanged", () => {
    const html = renderAbilities({ modifiers: { strength: "strengthMod" } }, { strength: 15 });

    expect(headerCell(html, "Caractéristique")).toContain("sm:w-[34%]");
    expect(headerCell(html, "Total")).toContain("sm:w-[18%]");
    expect(html).toContain("sm:not-sr-only");
  });
});

describe("character builder cards and summary — FR-ruleset-character-builder (Layout, summary)", () => {
  const cardRuleset = {
    ...fixtureRuleset,
    flow: {
      steps: fixtureRuleset.flow.steps.map((step) =>
        step.id === "class"
          ? {
              ...step,
              cards: [
                {
                  id: "classAndLevel",
                  title: { en: "Class and level", fr: "Classe et niveau" },
                  fields: ["class", "targetLevel"],
                },
              ],
            }
          : step,
      ),
    },
  };
  const cardEntries = fixtureEntries.map((entry) =>
    entry.key === "fighter"
      ? {
          ...entry,
          grants: entry.grants?.map((grant) => ({
            ...grant,
            label: { en: "Skills", fr: "Compétences" },
            description: { en: "Proficient skills.", fr: "Tu maîtrises ces compétences." },
          })),
        }
      : entry,
  );
  const renderKey = (answers: BuilderAnswers, key: string) => {
    const evaluation = evaluateBuilder({
      ruleset: cardRuleset,
      entries: cardEntries,
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    return render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === key)!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: a step card groups its fields under its title, each field keeping its own label", () => {
    const html = renderKey({ class: "fighter" }, "class");

    expect(html).toMatch(/<h3 id="[^"]*-card-classAndLevel" class="[^"]*text-primary-light">Classe et niveau<\/h3>/);
    expect(html).toMatch(/<h4 id="builder-class-class-title"[^>]*>Classe/);
    expect(html).toMatch(/<label data-slot="label" class="[^"]*text-sm[^"]*" for="builder-class-targetLevel">Level/);
  });

  it("edge: a grant shows its label, owner, number to choose, description and the count numbers", () => {
    const html = renderKey({ class: "fighter", classChoices: { "fighter-skills": ["athletics"] } }, "class");

    expect(html).toContain(">Compétences</h3>");
    expect(html).toContain("via Guerrier · choisis 2");
    expect(html).toContain("Tu maîtrises ces compétences.");
    expect(html).toContain("Encore 1 à choisir (2 au total).");
  });

  it("nominal: the summary has one card per page with a Modify button, then the sheet card", () => {
    const html = renderKey({ race: "dwarf", class: "fighter" }, "summary");

    expect(html).toContain(">Peuple</h3>");
    expect(html).toContain('aria-label="Modifier : Peuple"');
    expect(html).toContain('aria-label="Modifier : Classe"');
    expect(html).toContain("<dd");
    expect(html).toContain(">Statistiques du personnage</h3>");
    // Half width like the page cards (no full-width span).
    expect(html).not.toContain("lg:col-span-2");
    expect(html).not.toContain('aria-label="Modifier : Summary"');
  });
});

describe("character builder markup — FR-ruleset-character-builder (Placeholder)", () => {
  /** Fixture where the class page level field carries the given extra properties. */
  const renderClassPage = (levelField: Record<string, unknown>, locale: "fr" | "es" = "fr") => {
    const ruleset = structuredClone(fixtureRuleset);
    const classStep = ruleset.flow.steps.find((step) => step.id === "class")!;
    const level = classStep.fields.find((field) => field.id === "targetLevel")!;
    Object.assign(level, levelField);
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers: {},
      context: { mode: "creation", locale },
    });
    const page = evaluation.pages.find((candidate) => candidate.key === "class")!;
    return render(
      <BuilderPageFields
        page={page}
        evaluation={evaluation}
        answers={{}}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: an empty field shows its ruleset placeholder in the user's locale, muted", () => {
    const html = renderClassPage({ default: undefined, placeholder: { en: "E.g. 3", fr: "Ex. : 3" } });

    expect(html).toMatch(/<input[^>]*placeholder="Ex. : 3"/);
    expect(html).toMatch(/<input[^>]*class="[^"]*placeholder:text-muted-foreground/);
  });

  it("edge: the placeholder falls back to en, and a number field without one shows its min – max range", () => {
    expect(renderClassPage({ default: undefined, placeholder: { en: "E.g. 3" } }, "es")).toContain(
      'placeholder="E.g. 3"',
    );
    expect(renderClassPage({ default: undefined, config: { min: 1, max: 20 } })).toContain('placeholder="1 – 20"');
    // Neither placeholder nor range: no placeholder at all.
    expect(renderClassPage({ default: undefined })).not.toContain("placeholder=");
  });

  it("failure: a placeholder is never a value, the empty required field still raises its error", () => {
    const html = renderClassPage({ default: undefined, placeholder: { en: "E.g. 3", fr: "Ex. : 3" } });

    expect(html).toMatch(/<input[^>]*placeholder="Ex. : 3"[^>]*value=""|<input[^>]*value=""[^>]*placeholder="Ex. : 3"/);
    expect(html).toMatch(
      /<input[^>]*aria-invalid="true"[^>]*placeholder="Ex. : 3"|<input[^>]*placeholder="Ex. : 3"[^>]*aria-invalid="true"/,
    );
  });

  it("nominal: a field naming a sheet help shows the sheet « ? » button next to its label (FR-character-field-help)", () => {
    const html = renderClassPage({ sheetHelp: "level" });

    expect(html).toMatch(
      /data-slot="field-help"[^>]*aria-label="Aide : [^"]+"|aria-label="Aide : [^"]+"[^>]*data-slot="field-help"/,
    );
    expect(html).toMatch(/aria-label="Aide : [^"]*(Level|Niveau)[^"]*"/);
  });

  it("edge: without sheetHelp, or with an unknown one, no help button is shown", () => {
    expect(renderClassPage({})).not.toContain('data-slot="field-help"');
    expect(renderClassPage({ sheetHelp: "notASheetField" })).not.toContain('data-slot="field-help"');
  });
});

describe("character builder field widths — FR-ruleset-character-builder (Field widths)", () => {
  /** Fixture whose class page groups short and long texts and the level in one card. */
  const renderCardPage = () => {
    const ruleset = structuredClone(fixtureRuleset);
    const classStep = ruleset.flow.steps.find((step) => step.id === "class")!;
    classStep.fields.push(
      { id: "firstname", type: "text", label: { en: "First name", fr: "Prénom" } },
      { id: "lastname", type: "text", label: { en: "Last name", fr: "Nom" } },
      { id: "surname", type: "text", label: { en: "Nickname", fr: "Surnom" } },
      { id: "backstory", type: "text", label: { en: "Backstory", fr: "Histoire" }, config: { multiline: true } },
    );
    classStep.cards = [
      {
        id: "identity",
        title: { en: "Identity", fr: "Identité" },
        fields: ["firstname", "lastname", "surname", "class", "backstory", "targetLevel"],
      },
    ];
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers: {},
      context: { mode: "creation", locale: "fr" },
    });
    const page = evaluation.pages.find((candidate) => candidate.key === "class")!;
    return render(
      <BuilderPageFields
        page={page}
        evaluation={evaluation}
        answers={{}}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );
  };

  /** Class of the width cell holding the control `id`. */
  const cellClass = (html: string, id: string) => {
    const at = html.indexOf(`id="builder-class-${id}"`);
    const cell = html.lastIndexOf('<div class="min-w-0 ', at);
    return html.slice(cell, html.indexOf('"', cell + 12));
  };

  it("nominal: a card wraps its fields, short texts and long texts grow side by side, choice lists full width", () => {
    const html = renderCardPage();

    expect(html).toContain('<div class="flex min-w-0 flex-wrap gap-4">');
    expect(cellClass(html, "firstname")).toContain("grow basis-56");
    expect(cellClass(html, "surname")).toContain("grow basis-56");
    expect(cellClass(html, "backstory")).toContain("grow basis-[28rem]");
    expect(html).not.toContain("md:col-span-2");
  });

  it("edge: a number input is never wider than its value, even alone on its row", () => {
    const html = renderCardPage();

    expect(cellClass(html, "targetLevel")).toContain("grow basis-56");
    expect(html).toMatch(/data-slot="number-input"[^>]*class="[^"]*max-w-40/);
    // Standalone number field (own card): same narrow input.
    expect(renderPage({ race: "dwarf", class: "fighter", targetLevel: 2 }, "level-up:2")).toMatch(
      /data-slot="number-input"[^>]*class="[^"]*max-w-40/,
    );
  });
});

describe("character builder unknown field type — FR-ruleset-character-builder (Web builder UI)", () => {
  it("failure: a field type the client does not know renders nothing instead of breaking the page", () => {
    const evaluation = evaluate({ race: "dwarf" });
    const page = evaluation.pages.find((candidate) => candidate.key === "race")!;
    const unknown = { ...page.fields[0], id: "legacy", type: "acquiredList" as never };
    const html = render(
      <BuilderPageFields
        page={{ ...page, fields: [unknown, ...page.fields] }}
        evaluation={evaluation}
        answers={{}}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );

    expect(html).toContain("builder-race-race");
    expect(html).not.toContain("legacy");
  });
});

describe("character builder racial bonus — FR-ruleset-character-builder (Ability scores page)", () => {
  it("edge: with config.bonusPath the racial bonus shows before the base score is set", () => {
    const ruleset = structuredClone(fixtureRuleset);
    for (const step of ruleset.flow.steps) {
      for (const candidate of step.fields) {
        if (candidate.type === "abilityAllocation")
          candidate.config = { ...candidate.config, bonusPath: "abilityBonuses" };
      }
    }
    const answers = { race: "dwarf", abilityScores: { method: "standardArray", scores: {} } };
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    const html = render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === "abilities")!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );

    // Dwarf: constitution +2, shown while the base is still empty.
    expect(html).toMatch(
      /constitution<\/span>(?:<button[^>]*data-slot="field-help"[\s\S]*?<\/button>)?<\/span><\/th>.*?\+2<\/td>/,
    );
  });
});

describe("character builder suggestion line — FR-ruleset-character-builder (Suggested values)", () => {
  const renderLevel = (targetLevel: number, hideSuggestion: boolean) => {
    const ruleset = structuredClone(fixtureRuleset);
    const level = ruleset.flow.steps
      .flatMap((step) => step.fields)
      .find((candidate) => candidate.id === "targetLevel")!;
    if (hideSuggestion) level.config = { ...level.config, hideSuggestion: true };
    const answers = { targetLevel };
    const evaluation = evaluateBuilder({
      ruleset,
      entries: fixtureEntries,
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    return render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === "class")!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: a value different from the suggestion shows « Revenir à la suggestion »", () => {
    expect(renderLevel(4, false)).toContain("Revenir à la suggestion");
  });

  it("edge: back on the suggested value, the line disappears", () => {
    expect(renderLevel(1, false)).not.toContain("Revenir à la suggestion");
  });

  it("failure guard: config.hideSuggestion (target level) never shows the line", () => {
    expect(renderLevel(4, true)).not.toContain("Revenir à la suggestion");
  });
});

describe("character builder classes card and messages — FR-ruleset-character-builder (Multiclass in creation)", () => {
  /** Class page of the fixture: class and second class with their levels in one `selectSlots` card. */
  const renderClasses = (answers: BuilderAnswers) => {
    const ruleset = structuredClone(fixtureRuleset);
    const classStep = ruleset.flow.steps.find((step) => step.id === "class")!;
    classStep.fields.push(
      { id: "classLevels", type: "number", label: { en: "Levels", fr: "Niveaux dans cette classe" }, default: 1 },
      { id: "secondClass", type: "entitySelect", label: { en: "Second class" }, source: { type: "class" } },
      { id: "secondClassLevels", type: "number", label: { en: "Levels", fr: "Niveaux dans cette classe" }, default: 1 },
    );
    classStep.cards = [
      {
        id: "classes",
        title: { en: "Classes", fr: "Classes et niveaux" },
        fields: ["class", "classLevels", "secondClass", "secondClassLevels"],
        selectSlots: [
          { select: "class", fields: ["classLevels"] },
          { select: "secondClass", fields: ["secondClassLevels"] },
        ],
      },
    ];
    const evaluation = evaluateBuilder({
      ruleset,
      entries: [
        ...fixtureEntries,
        { type: "class", key: "rogue", label: { en: "Rogue", fr: "Roublard" }, data: { hitDie: 8 } },
      ],
      answers,
      context: { mode: "creation", locale: "fr" },
    });
    return render(
      <BuilderPageFields
        page={evaluation.pages.find((candidate) => candidate.key === "class")!}
        evaluation={evaluation}
        answers={answers}
        onAnswersChange={() => undefined}
        entryLabel={(entryKey) => entryKey}
        onGoToPage={() => undefined}
      />,
    );
  };

  it("nominal: the classes are one checkbox list, the checked class levels field is labelled with its name", () => {
    const html = renderClasses({ class: "fighter" });

    expect(html).toContain("Classes et niveaux");
    expect(html).toContain('role="group"');
    expect(html).not.toContain('type="radio"');
    expect(html).toMatch(/<label data-slot="label" class="[^"]*" for="builder-class-classLevels">Guerrier<\/label>/);
    expect(html).not.toContain('id="builder-class-secondClassLevels"');
    expect(html).not.toContain("Classe de départ");
  });

  it("edge: with two checked classes both levels fields share one row, the other classes are disabled", () => {
    const html = renderClasses({ class: "fighter", secondClass: "wizard" });

    expect(html).toMatch(
      /<div class="flex min-w-0 flex-wrap gap-4">(?:(?!flex-wrap gap-4).)*builder-class-classLevels(?:(?!flex-wrap gap-4).)*builder-class-secondClassLevels/,
    );
    expect(html).toContain(">Magicien</label>");
    expect(html).toMatch(/disabled=""[^>]*id="builder-class-class-rogue"/);
  });

  it("failure: a ruleset validation message replaces the generic « not allowed » text", () => {
    const html = render(
      <BuilderFieldMessages
        domId="field"
        issues={[
          {
            code: "validation-failed",
            severity: "error",
            fieldId: "abilityScores",
            message: "Roublard : 13 en Dextérité conseillé pour multiclasser.",
          },
        ]}
      />,
    );

    expect(html).toContain("Roublard : 13 en Dextérité conseillé pour multiclasser.");
    expect(html).not.toContain("autorisée");
  });
});
