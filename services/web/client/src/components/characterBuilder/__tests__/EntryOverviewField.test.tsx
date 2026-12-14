import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useDistanceUnit", () => ({
  useDistanceUnit: () => ({
    displayFt: (feet: number) => Math.round(feet * 0.3),
    unitLabel: "m",
    secondaryFt: null,
    secondaryUnitLabel: null,
  }),
}));
import messages from "@/../messages/fr.json";
import { EntryOverviewField } from "@/components/characterBuilder/fields/EntryOverviewField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Class transition page of the builder: description, overview facts, features as collapsed rows (level, description on demand).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: entryOverview)
 */

const field = (overview: EvaluatedField["overview"]): EvaluatedField => ({
  id: "classOverview",
  type: "entryOverview",
  label: "Ta classe",
  required: false,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  overview,
});

const render = (overview: EvaluatedField["overview"]) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <EntryOverviewField {...({ field: field(overview), domId: "builder-class-overview" } as BuilderFieldProps)} />
    </NextIntlClientProvider>,
  );

describe("EntryOverviewField — FR-ruleset-character-builder (entryOverview)", () => {
  it("nominal: shows the class, its facts, then each feature with its level, parent and description", () => {
    const html = render([
      {
        entry: {
          type: "class",
          key: "fighter",
          label: "Guerrier",
          description: "Maître des armes.",
          tags: [],
          data: {},
        },
        facts: [{ id: "saves", label: "Jets de sauvegarde", format: "keys", items: [{ label: "Force" }] }],
        features: [
          {
            key: "second-wind",
            type: "class-feature",
            label: "Second souffle",
            level: 1,
            description: "Regagne 1d10 PV.",
          },
          { key: "improved-critical", type: "subclass-feature", label: "Critique amélioré", level: 3, via: "Champion" },
        ],
      },
    ]);

    expect(html).toContain("Guerrier");
    // The entry description and its facts stay visible (body text, not a muted subtitle).
    expect(html).toContain('<p class="whitespace-pre-wrap wrap-break-word text-sm md:text-base">Maître des armes.</p>');
    expect(html).toContain("Jets de sauvegarde");
    expect(html).toContain(">Capacités et traits</h4>");
    // Features are collapsed sheet list rows: name + summary (level · via), the description on demand.
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-label="Second souffle"/);
    expect(html).toContain("Niveau 1");
    expect(html).toContain("via Champion");
    expect(html).not.toContain("Regagne 1d10 PV.");
    // Plain rows inside the card, never nested cards.
    expect(html.match(/data-slot="card"/g)).toHaveLength(1);
    expect(html.match(/<section/g)).toHaveLength(1);
  });

  it("edge: an entry without features shows no « Capacités et traits » section", () => {
    const html = render([
      { entry: { type: "class", key: "x", label: "Classe X", tags: [], data: {} }, facts: [], features: [] },
    ]);

    expect(html).toContain("Classe X");
    expect(html).not.toContain("Capacités et traits");
  });

  it("edge: a feature without a numeric level shows no « Niveau » label (never « Niveau » alone)", () => {
    const html = render([
      {
        entry: { type: "race", key: "elf", label: "Elfe", tags: [], data: {} },
        facts: [],
        features: [
          { key: "darkvision", type: "racial-trait", label: "Vision dans le noir", level: null as unknown as number },
          { key: "trance", type: "racial-trait", label: "Transe" },
          { key: "keen", type: "racial-trait", label: "Sens aiguisés", level: 1 },
        ],
      },
    ]);

    expect(html).toContain("Niveau 1");
    expect(html.match(/>Niveau /g)).toHaveLength(1);
    expect(html).not.toMatch(/>Niveau\s*</);
  });

  it("failure: without a chosen entry the page says to choose one first", () => {
    expect(render([])).toContain("Choisis d&#x27;abord une option à la page précédente.");
  });

  it("edge: a feature without description is a plain row, with nothing to open", () => {
    const html = render([
      {
        entry: { type: "class", key: "fighter", label: "Guerrier", tags: [], data: {} },
        facts: [],
        features: [{ key: "improved-critical", type: "subclass-feature", label: "Critique amélioré", level: 3 }],
      },
    ]);

    expect(html).toContain("Critique amélioré");
    expect(html).toContain("Niveau 3");
    expect(html).not.toContain("aria-expanded");
  });
});
