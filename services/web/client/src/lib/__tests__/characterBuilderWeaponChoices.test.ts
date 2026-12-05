import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatEntryFact } from "@/lib/characterBuilder/entryFacts";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import { evaluateOptionSummary, fillTemplate } from "@/lib/rulesetEngine/summaries";
import type { BuilderAnswers, BuilderRuleset, ResolvedEntry, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * Weapon choices of the Equipment page: damage and attack computed for the character under each weapon name, and
 * the weapon facts (damage, type, kind, properties) in its details.
 * @see FR-ruleset-character-builder — Equipment page (Weapon choices), Declarative primitives (entryFacts: keyParams)
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

const meters = (feet: number) => `${Math.round(feet * 0.3 * 10) / 10}m`;

/** Hill dwarf Fighter (no STR bonus): STR and DEX as given, proficiency +2, Pack A (a martial weapon to choose). */
const fighter = (scores?: { strength: number; dexterity: number }): BuilderAnswers => ({
  race: "dwarf",
  raceChoices: { "dwarf-subrace": ["hill-dwarf"] },
  class: "fighter",
  classLevels: 1,
  background: "soldier",
  ...(scores
    ? {
        abilityScores: {
          method: "roll",
          scores: { ...scores, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 },
        },
      }
    : {}),
});

/** Weapon options of the « Arme » choice card (Pack A: a martial weapon and a shield). */
const weapons = (answers: BuilderAnswers) => {
  const result = evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr" } });
  const grant = result.pages
    .find((page) => page.key === "equipment")
    ?.fields.find((field) => field.id === "equipmentChoices")
    ?.grants?.find((candidate) => candidate.id === "fighter-martial-1");
  return new Map((grant?.options ?? []).map((option) => [option.key, option]));
};

describe("weapon choice summaries (dnd5e seed) — FR-ruleset-character-builder (Equipment page: Weapon choices)", () => {
  it("nominal: a STR weapon adds the STR modifier to its damage and the proficiency bonus to its attack", () => {
    const options = weapons(fighter({ strength: 16, dexterity: 12 }));

    expect(options.get("greataxe")?.summary).toBe("1d12 + 3 · Tranchant · +5 au toucher");
    // Versatile: the two-handed damage follows.
    expect(options.get("longsword")?.summary).toBe("1d8 + 3 · 1d10 + 3 à deux mains · Tranchant · +5 au toucher");
  });

  it("nominal: a finesse weapon takes the better of STR and DEX, a ranged weapon always DEX", () => {
    const options = weapons(fighter({ strength: 10, dexterity: 16 }));

    expect(options.get("rapier")?.summary).toBe("1d8 + 3 · Perforant · +5 au toucher");
    expect(options.get("longbow")?.summary).toBe("1d8 + 3 · Perforant · +5 au toucher");
    expect(options.get("greataxe")?.summary).toBe("1d12 · Tranchant · +2 au toucher");
    // STR higher: the rapier keeps STR, the longbow still uses DEX.
    const strong = weapons(fighter({ strength: 16, dexterity: 12 }));
    expect(strong.get("rapier")?.summary).toBe("1d8 + 3 · Perforant · +5 au toucher");
    expect(strong.get("longbow")?.summary).toBe("1d8 + 1 · Perforant · +3 au toucher");
  });

  it("edge: without ability scores the modifiers are those of a 10, a negative modifier is subtracted", () => {
    expect(weapons(fighter()).get("greataxe")?.summary).toBe("1d12 · Tranchant · +2 au toucher");
    expect(weapons(fighter({ strength: 8, dexterity: 10 })).get("warhammer")?.summary).toBe(
      "1d8 − 1 · 1d10 − 1 à deux mains · Contondant · +1 au toucher",
    );
  });

  it("failure guard: a weapon without damage (net) has no summary, nor any non-weapon option", () => {
    const options = weapons(fighter({ strength: 16, dexterity: 12 }));

    expect(options.get("net")).toBeDefined();
    expect(options.get("net")?.summary).toBeUndefined();
    const result = evaluateBuilder({
      ruleset,
      entries,
      answers: fighter({ strength: 16, dexterity: 12 }),
      context: { mode: "creation", locale: "fr" },
    });
    const packs = result.pages.find((page) => page.key === "equipment")?.fields[0]?.options ?? [];
    expect(packs.every((pack) => pack.summary === undefined)).toBe(true);
  });
});

describe("weapon facts (dnd5e seed) — FR-ruleset-character-builder (entryFacts: keyParams)", () => {
  const facts = (key: string) =>
    Object.fromEntries(
      (weapons(fighter({ strength: 16, dexterity: 12 })).get(key)?.facts ?? []).map((fact) => [
        fact.label,
        formatEntryFact(fact, meters),
      ]),
    );

  it("nominal: a longbow lists its damage, type, kind and translated properties, ranges in the distance unit", () => {
    expect(facts("longbow")).toEqual({
      Dégâts: "1d8",
      "Type de dégâts": "Perforant",
      Attaque: "À distance",
      Propriétés: "Munitions (45m/180m), Lourde, À deux mains",
    });
  });

  it("edge: a non-range parameter is shown in parentheses", () => {
    expect(facts("longsword").Propriétés).toBe("Polyvalente (1d10)");
    expect(facts("whip").Propriétés).toBe("Finesse, Allonge");
  });

  it("failure guard: the net, without damage, keeps only its kind and properties", () => {
    expect(facts("net")).toEqual({ Attaque: "À distance", Propriétés: "Spéciale, Lancer (1.5m/4.5m)" });
  });
});

describe("option summary primitive — FR-ruleset-character-builder (config.optionSummaries)", () => {
  const option: ResolvedEntry = { type: "weapon", key: "club", label: "Gourdin", tags: [], data: { damage: "1d4" } };
  const scope = { option, bonus: 2 };
  const labels = (key: string) => ({ "bludgeoning-damage": "Contondant" })[key];
  const declaration = {
    types: ["weapon"],
    values: { bonus: { var: "bonus" }, total: { "+": [{ var: "values.bonus" }, 1] }, type: "bludgeoning-damage" },
    texts: [
      { when: { var: "option.data.missing" }, text: { fr: "jamais" } },
      { text: { fr: "{var:option.data.damage} +{var:values.total} · {label:values.type}", en: "{var:option.label}" } },
    ],
  };

  it("nominal: values are evaluated in order, the first passing text is filled", () => {
    expect(evaluateOptionSummary([declaration], option, scope, "fr", labels)).toBe("1d4 +3 · Contondant");
    expect(evaluateOptionSummary([declaration], option, scope, "en", labels)).toBe("Gourdin");
  });

  it("edge: an unknown label key stays the key, a missing value is empty", () => {
    expect(fillTemplate("{label:option.key}|{var:option.data.none}|", scope, "fr", labels)).toBe("club||");
  });

  it("failure guard: another entry type, no passing text or an invalid config give no summary", () => {
    expect(evaluateOptionSummary([declaration], { ...option, type: "armor" }, scope, "fr", labels)).toBeUndefined();
    const never = { ...declaration, texts: [declaration.texts[0]] };
    expect(evaluateOptionSummary([never], option, scope, "fr", labels)).toBeUndefined();
    expect(evaluateOptionSummary({ texts: [] }, option, scope, "fr", labels)).toBeUndefined();
  });
});
