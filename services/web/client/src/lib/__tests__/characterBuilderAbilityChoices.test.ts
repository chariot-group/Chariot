import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type { BuilderAnswers, BuilderRuleset, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * Ability choices of a level page (ASI +2 / +1 +1): each ability card shows its score and modifier before the page,
 * and a chosen card the score and modifier with this page's choices.
 * @see FR-ruleset-character-builder — Level-up (Ability choices of a level page)
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

/** Hill dwarf Fighter (CON +2, WIS +1): STR 14, DEX 15. */
const fighter = (classLevels: number, levelChoices: BuilderAnswers[string] = {}): BuilderAnswers => ({
  race: "dwarf",
  raceChoices: { "dwarf-subrace": ["hill-dwarf"] },
  class: "fighter",
  classLevels,
  background: "soldier",
  abilityScores: {
    method: "roll",
    scores: { strength: 14, dexterity: 15, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 },
  },
  levelChoices,
});

const evaluate = (answers: BuilderAnswers) =>
  evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr" } });

/** Summary line of each ability option of a grant: key → summary. */
const summaries = (answers: BuilderAnswers, pageKey: string, grantId: string, fieldId = "levelChoices") => {
  const grant = evaluate(answers)
    .pages.find((page) => page.key === pageKey)
    ?.fields.find((field) => field.id === fieldId)
    ?.grants?.find((candidate) => candidate.id === grantId);
  return Object.fromEntries((grant?.options ?? []).map((option) => [option.key, option.summary]));
};

describe("ability choices of a level page — FR-ruleset-character-builder (Level-up)", () => {
  it("nominal: « +2 à une caractéristique » shows the scores before the page, Force chosen shows its new score", () => {
    const lines = summaries(
      fighter(4, { "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] } }),
      "level-up:4",
      "asi-plus-two-ability",
    );

    expect(lines.strength).toBe("14 (+2) → 16 (+3)");
    expect(lines.dexterity).toBe("15 (+2)");
    expect(lines.constitution).toBe("16 (+3)");
    expect(lines.intelligence).toBe("8 (−1)");
  });

  it("edge: « +1 à deux caractéristiques » on an odd score, and an earlier improvement counted in the start score", () => {
    const plusOne = summaries(
      fighter(4, { "4": { "fighter-asi-4": ["asi-plus-one-one"], "asi-plus-one-abilities": ["dexterity", "wisdom"] } }),
      "level-up:4",
      "asi-plus-one-abilities",
    );
    expect(plusOne.dexterity).toBe("15 (+2) → 16 (+3)");
    expect(plusOne.wisdom).toBe("13 (+1) → 14 (+2)");
    expect(plusOne.strength).toBe("14 (+2)");

    const level6 = summaries(
      fighter(6, {
        "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] },
        "6": { "fighter-asi-6": ["asi-plus-two"] },
      }),
      "level-up:6",
      "asi-plus-two-ability",
    );
    // The level 4 improvement is part of the score before page 6; a later page never counts on page 4.
    expect(level6.strength).toBe("16 (+3)");
  });

  it("failure guard: the race ability choices (half-elf, Ability scores page) show no summary line", () => {
    const lines = summaries(
      {
        race: "half-elf",
        class: "fighter",
        classLevels: 1,
        abilityChoices: { "half-elf-abilities": ["strength", "dexterity"] },
      },
      "ability-scores",
      "half-elf-abilities",
      "abilityChoices",
    );

    expect(Object.keys(lines)).toContain("strength");
    expect(Object.values(lines).every((line) => line === undefined)).toBe(true);
  });
});
