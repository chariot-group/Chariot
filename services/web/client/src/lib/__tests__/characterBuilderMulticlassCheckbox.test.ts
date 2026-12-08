import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type { BuilderAnswers, BuilderEvaluation, BuilderRuleset, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * « Multiclasser à ce niveau »: on a level page of a single-class character, the other classes are disabled until the
 * checkbox is checked.
 * @see FR-ruleset-character-builder — Multiclass in creation (Multiclasser à ce niveau)
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

/** Fighter going to level 3, DEX 10 (Roublard prerequisite unmet). */
const fighter = (extra: BuilderAnswers = {}): BuilderAnswers => ({
  race: "human",
  class: "fighter",
  classLevels: 3,
  background: "soldier",
  abilityScores: {
    method: "roll",
    scores: { strength: 15, dexterity: 10, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 },
  },
  ...extra,
});

const evaluate = (answers: BuilderAnswers) =>
  evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr" } });
const field = (result: BuilderEvaluation, level: number, id: string) =>
  result.pages.find((page) => page.key === `level-up:${level}`)?.fields.find((candidate) => candidate.id === id);
const option = (result: BuilderEvaluation, level: number, key: string) =>
  field(result, level, "levelClass")?.options?.find((candidate) => candidate.key === key);

describe("« Multiclasser à ce niveau » — FR-ruleset-character-builder (Multiclass in creation)", () => {
  it("nominal: unchecked, only the current class can take the level; checked, another class can (with its advice)", () => {
    const unchecked = evaluate(fighter());
    expect(field(unchecked, 2, "multiclass")).toMatchObject({ type: "checkbox", value: false });
    expect(option(unchecked, 2, "fighter")?.disabled).toBeUndefined();
    expect(option(unchecked, 2, "rogue")).toMatchObject({
      disabled: true,
      disabledReason: "Coche « Multiclasser à ce niveau » pour prendre une autre classe",
    });

    const checked = evaluate(fighter({ multiclass: { "2": true }, levelClass: { "2": "rogue" } }));
    expect(option(checked, 2, "rogue")?.disabled).toBeUndefined();
    expect(option(checked, 2, "rogue")?.warning).toBe("13 en Dextérité conseillé pour multiclasser");
    expect(field(checked, 2, "levelClass")?.value).toBe("rogue");
    expect(checked.state.classes).toMatchObject({ of: { fighter: 2, rogue: 1 } });
  });

  it("edge: with a second class planned, or once taken, no checkbox and only the two classes", () => {
    const planned = evaluate(fighter({ classLevels: 2, secondClass: "rogue", secondClassLevels: 1 }));
    expect(field(planned, 2, "multiclass")).toBeUndefined();
    expect(
      field(planned, 3, "levelClass")
        ?.options?.map((candidate) => candidate.key)
        .sort(),
    ).toEqual(["fighter", "rogue"]);
    expect(option(planned, 3, "rogue")?.disabled).toBeUndefined();

    const taken = evaluate(fighter({ multiclass: { "2": true }, levelClass: { "2": "rogue" } }));
    expect(field(taken, 3, "multiclass")).toBeUndefined();
    expect(
      field(taken, 3, "levelClass")
        ?.options?.map((candidate) => candidate.key)
        .sort(),
    ).toEqual(["fighter", "rogue"]);
  });

  it("failure guard: unchecking after choosing Roublard gives the level back to Guerrier, with a warning", () => {
    const result = evaluate(fighter({ multiclass: { "2": false }, levelClass: { "2": "rogue" } }));

    expect(field(result, 2, "levelClass")?.value).toBe("fighter");
    expect(result.state.classes).toMatchObject({ of: { fighter: 3 } });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ fieldId: "levelClass", code: "answer-dropped", severity: "warning", message: "rogue" }),
    );
    // A non-boolean answer is refused.
    const invalid = evaluate(fighter({ multiclass: { "2": "yes" } }));
    expect(invalid.issues).toContainEqual(
      expect.objectContaining({ fieldId: "multiclass", code: "invalid-value", severity: "error" }),
    );
  });
});
