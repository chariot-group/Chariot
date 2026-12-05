import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { factCellSpans, formatEntryFact } from "@/lib/characterBuilder/entryFacts";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type { BuilderAnswers, BuilderRuleset, EntryFact, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * Technical summary of the builder options (`entryFacts`), on the D&D 5e seed.
 * @see FR-ruleset-character-builder — Declarative primitives (entryFacts), Web builder UI (details popover)
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

const meters = (feet: number) => `${Math.round(feet * 0.3 * 10) / 10}m`;

/** Fact lines of an option of a page field (or of a grant of it): label → text. */
const factsOf = (answers: BuilderAnswers, pageKey: string, optionKey: string, testRuleset = ruleset) => {
  const result = evaluateBuilder({
    ruleset: testRuleset,
    entries,
    answers,
    context: { mode: "creation", locale: "fr" },
  });
  const fields = result.pages.find((page) => page.key === pageKey)?.fields ?? [];
  const option = fields
    .flatMap((field) => [...(field.options ?? []), ...(field.grants ?? []).flatMap((grant) => grant.options)])
    .find((candidate) => candidate.key === optionKey);
  return Object.fromEntries(
    (option?.facts ?? []).map((fact: EntryFact) => [fact.label, formatEntryFact(fact, meters)]),
  );
};

describe("builder entry facts — FR-ruleset-character-builder (entryFacts)", () => {
  it("nominal: « Elfe » shows its ability bonus, size, speed, darkvision, languages, skill and traits", () => {
    const elf = factsOf({}, "choices", "elf");

    expect(elf).toMatchObject({
      Caractéristiques: "Dextérité +2",
      Taille: "Moyenne",
      Vitesse: "9m",
      Sens: "Vision dans le noir (18m)",
      Langues: "Commun, Elfique",
      Compétences: "Perception",
    });
    expect(elf["Capacités et traits"]).toContain("Transe");
    // « Capacités et traits » comes first.
    expect(Object.keys(elf)[0]).toBe("Capacités et traits");
  });

  it("nominal: the drow subrace shows Charisme +1 and its superior darkvision", () => {
    const drow = factsOf({ race: "elf" }, "choices", "drow");

    expect(drow.Caractéristiques).toBe("Charisme +1");
    expect(drow.Sens).toBe("Vision dans le noir (36m)");
    expect(drow.Armes).toContain("Rapière");
  });

  it("nominal: « Guerrier » details show its features first, hit die and proficiencies, no suggested data", () => {
    const fighter = factsOf({ race: "human" }, "choices", "fighter");

    expect(fighter["Dé de vie"]).toBe("d10");
    expect(fighter.Armures).toBeTruthy();
    expect(Object.keys(fighter)[0]).toBe("Capacités et traits");
    // Suggested data are left to the overview page.
    expect(fighter).not.toHaveProperty("Jets de sauvegarde");
    expect(fighter).not.toHaveProperty("Caractéristiques principales");
  });

  it("edge: a background shows its skills, equipment and gold; empty sources are left out", () => {
    const acolyte = factsOf({ race: "human", class: "fighter", classLevels: 1 }, "choices", "acolyte");

    expect(acolyte.Compétences).toBe("Perspicacité, Religion");
    expect(acolyte["Or (po)"]).toBe("15");
    expect(acolyte.Équipement).toContain("Symbole sacré");
    // No speed or size on a background.
    expect(acolyte).not.toHaveProperty("Vitesse");
    expect(acolyte).not.toHaveProperty("Taille");
  });

  it("edge: without entryFacts in the ruleset, options carry no facts", () => {
    expect(factsOf({}, "choices", "elf", { ...ruleset, entryFacts: undefined })).toEqual({});
  });

  it("failure: a fact naming an unknown key keeps the key as text, a non-numeric distance is dropped", () => {
    const facts: EntryFact[] = [
      { id: "languages", label: "Langues", format: "keys", items: [{ label: "unknown-tongue" }] },
      { id: "speed", label: "Vitesse", format: "distance", items: [{}] },
      { id: "bonus", label: "Caractéristiques", format: "bonuses", items: [{ label: "Force", value: -2 }] },
    ];
    expect(facts.map((fact) => formatEntryFact(fact, meters))).toEqual(["unknown-tongue", "", "Force -2"]);
  });
});

describe("builder entry facts layout — FR-ruleset-character-builder (details popover)", () => {
  it("nominal: short values pair up, long values take the full row, in the fact order", () => {
    // Elfe: Caractéristiques | Taille, Vitesse (alone: Sens is long), Sens, Langues | Compétences, Traits.
    expect(
      factCellSpans([
        "Dextérité +2",
        "Moyenne",
        "9m",
        "Vision dans le noir (18m)",
        "Commun, Elfique",
        "Perception",
        "Vision dans le noir, Ascendance féerique, Sens aiguisés, Transe",
      ]),
    ).toEqual([false, false, true, true, false, false, true]);
  });

  it("edge: a last short value alone takes the full row, a short value in the second column stays", () => {
    expect(factCellSpans(["d8", "Sagesse", "Intelligence"])).toEqual([false, false, true]);
    expect(factCellSpans([])).toEqual([]);
  });
});

describe("builder class overview — FR-ruleset-character-builder (entryOverview)", () => {
  const overview = (answers: BuilderAnswers) => {
    const result = evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr" } });
    const page = result.pages.find((candidate) => candidate.key === "choices-overview");
    const blocks = page?.fields[0]?.overview ?? [];
    return { page, blocks, block: blocks.find((candidate) => candidate.entry.type === "class") };
  };

  it("nominal: after « Guerrier » level 3, the page explains the class: facts then features up to level 3", () => {
    const { page, block } = overview({ race: "human", class: "fighter", classLevels: 3 });
    const facts = Object.fromEntries((block?.facts ?? []).map((fact) => [fact.label, formatEntryFact(fact, meters)]));
    const levels = (block?.features ?? []).map((feature) => feature.level ?? 0);

    expect(block?.entry.key).toBe("fighter");
    expect(facts["Jets de sauvegarde"]).toBe("Force, Constitution");
    expect(facts["Caractéristiques principales"]).toBeTruthy();
    expect(facts["Dé de vie"]).toBe("d10");
    // Features are listed below, not as a fact.
    expect(facts).not.toHaveProperty("Capacités et traits");
    expect(block?.features.map((feature) => feature.label)).toEqual(["Style de combat", "Second souffle", "Fougue"]);
    expect(Math.max(...levels)).toBeLessThanOrEqual(3);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(block?.features.every((feature) => feature.description)).toBe(true);
    // Read-only page: nothing blocks « Next ».
    expect(page?.complete).toBe(true);
  });

  it("edge: at level 1 only the level-1 features are listed", () => {
    const { block } = overview({ race: "human", class: "fighter", classLevels: 1 });
    const features = block?.features ?? [];

    expect(features.length).toBeGreaterThan(0);
    expect(features.every((feature) => (feature.level ?? 1) <= 1)).toBe(true);
    expect(features.map((feature) => feature.label)).not.toContain("Fougue");
  });

  it("edge: race, subrace, class and background each get their block, in the order of the choices", () => {
    const { blocks } = overview({
      race: "elf",
      identityChoices: { "elf-subrace": ["drow"] },
      class: "fighter",
      background: "acolyte",
    });

    expect(blocks.map((candidate) => candidate.entry.key)).toEqual(["elf", "drow", "fighter", "acolyte"]);
  });

  it("failure: without a chosen class the page has no class block", () => {
    const { blocks, block } = overview({ race: "human" });

    expect(block).toBeUndefined();
    expect(blocks.map((candidate) => candidate.entry.key)).toEqual(["human"]);
  });
});

/** Options of a page field and of its grants. */
const pageOptions = (answers: BuilderAnswers, pageKey: string, testEntries = entries) => {
  const result = evaluateBuilder({
    ruleset,
    entries: testEntries,
    answers,
    context: { mode: "creation", locale: "fr" },
  });
  const fields = result.pages.find((page) => page.key === pageKey)?.fields ?? [];
  return fields.flatMap((field) => [
    ...(field.options ?? []),
    ...(field.grants ?? []).flatMap((grant) => grant.options),
  ]);
};

describe("builder skill icons in facts — FR-ruleset-character-builder (Skill icons in facts)", () => {
  const acolyteFact = (label: string) => {
    const result = evaluateBuilder({
      ruleset,
      entries,
      answers: { race: "human", class: "fighter", classLevels: 1 },
      context: { mode: "creation", locale: "fr" },
    });
    const option = (result.pages.find((page) => page.key === "choices")?.fields ?? [])
      .flatMap((field) => field.options ?? [])
      .find((candidate) => candidate.key === "acolyte");
    return option?.facts?.find((fact) => fact.label === label);
  };

  it("nominal: the Acolyte skills carry their sheet key, for the sheet icon", () => {
    expect(acolyteFact("Compétences")?.items).toEqual([
      { label: "Perspicacité", sheetKey: "insight" },
      { label: "Religion", sheetKey: "religion" },
    ]);
  });

  it("edge: a fact without skills (equipment) carries no sheet key", () => {
    const equipment = acolyteFact("Équipement");
    expect(equipment?.items.length).toBeGreaterThan(0);
    expect(equipment?.items.every((item) => item.sheetKey === undefined)).toBe(true);
  });
});

describe("builder option sections — FR-ruleset-character-builder (Option sections)", () => {
  it("nominal: the Monk tool choice gives each tool the label of its category", () => {
    const tools = pageOptions({ race: "human", class: "monk", classLevels: 1 }, "proficiencies").filter(
      (option) => option.type === "tool",
    );

    expect(tools.find((option) => option.key === "brewers-supplies")?.section).toBe("Outils d'artisan");
    expect(tools.find((option) => option.key === "lute")?.section).toBe("Instruments de musique");
  });

  it("edge: subraces all share the section of their race", () => {
    const subraces = pageOptions({ race: "elf" }, "choices").filter((option) => option.type === "subrace");

    expect(subraces.length).toBeGreaterThan(1);
    expect(new Set(subraces.map((option) => option.section))).toEqual(new Set(["Elfe"]));
  });

  it("failure: an option whose parentKey names no catalog entry gets no section", () => {
    const orphanEntries = entries.map((entry) =>
      entry.type === "tool" && entry.key === "lute" ? { ...entry, parentKey: "unknown-category" } : entry,
    );
    const lute = pageOptions({ race: "human", class: "monk", classLevels: 1 }, "proficiencies", orphanEntries).find(
      (option) => option.key === "lute",
    );

    expect(lute).toBeDefined();
    expect(lute?.section).toBeUndefined();
  });
});
