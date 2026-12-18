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
import { LevelGainsField } from "@/components/characterBuilder/fields/LevelGainsField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { formatLevelGainFact } from "@/lib/characterBuilder/levelGains";
import type { EvaluatedField, LevelGains } from "@/lib/rulesetEngine/types";

/**
 * « Ce que tu gagnes au niveau n » card under the class of a level page: progression facts, new class, new features.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: levelGains)
 */

const field = (gains: LevelGains | undefined): EvaluatedField => ({
  id: "levelGains",
  type: "levelGains",
  label: "Ce que tu gagnes au niveau 4",
  required: false,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  gains,
});

const render = (gains: LevelGains | undefined) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <LevelGainsField {...({ field: field(gains), domId: "builder-level-gains" } as BuilderFieldProps)} />
    </NextIntlClientProvider>,
  );

describe("LevelGainsField — FR-ruleset-character-builder (levelGains)", () => {
  it("nominal: shows the facts, the new class and each feature with its description, under a named card", () => {
    const html = render({
      facts: [
        { id: "proficiencyBonus", label: "Bonus de maîtrise", format: "bonus", value: 3, previous: 2 },
        { id: "hitDie", label: "Dé de vie", format: "die", value: 8 },
      ],
      entries: [
        {
          entry: { type: "class", key: "rogue", label: "Roublard", description: "Expert rusé.", tags: [], data: {} },
          facts: [{ id: "armors", label: "Armures", format: "keys", items: [{ label: "Armures légères" }] }],
          features: [],
        },
      ],
      features: [
        {
          key: "sneak-attack",
          type: "class-feature",
          label: "Attaque sournoise",
          level: 1,
          description: "1d6 dégâts.",
        },
      ],
    });

    expect(html).toContain('aria-labelledby="builder-level-gains-heading"');
    expect(html).toContain("Ce que tu gagnes au niveau 4");
    expect(html).toContain("+2 → +3");
    expect(html).toContain("d8");
    expect(html).toContain("Nouvelle classe : Roublard");
    expect(html).toContain('<p class="whitespace-pre-wrap wrap-break-word text-sm md:text-base">Expert rusé.</p>');
    expect(html).toContain("Armures légères");
    expect(html).toContain("Capacités et traits");
    expect(html).toContain("Attaque sournoise");
    // Guard: the level pages keep their feature rows open (only the Overview page collapses them).
    expect(html).toContain("1d6 dégâts.");
    expect(html).not.toContain("aria-expanded");
    expect(html).toContain("1d6 dégâts.");
  });

  it("edge: features only, without facts nor new class", () => {
    const html = render({
      facts: [],
      entries: [],
      features: [{ key: "action-surge", type: "class-feature", label: "Fougue", level: 2 }],
    });

    expect(html).toContain("Fougue");
    expect(html).not.toContain("Nouvelle classe");
    expect(html).not.toContain("<dl");
  });

  it("failure: nothing gained shows an explicit line, never an empty card", () => {
    for (const gains of [undefined, { facts: [], entries: [], features: [] }]) {
      const html = render(gains);
      expect(html).toContain("Rien de nouveau à ce niveau, hormis tes points de vie.");
      expect(html).not.toContain("Capacités et traits");
    }
  });
});

describe("formatLevelGainFact — FR-ruleset-character-builder (levelGains)", () => {
  it("formats a die, a signed bonus and a plain change", () => {
    expect(formatLevelGainFact({ id: "d", label: "", format: "die", value: 10 })).toBe("d10");
    expect(formatLevelGainFact({ id: "b", label: "", format: "bonus", value: 3, previous: 2 })).toBe("+2 → +3");
    expect(formatLevelGainFact({ id: "v", label: "", format: "value", value: 2, previous: 1 })).toBe("1 → 2");
  });
});
