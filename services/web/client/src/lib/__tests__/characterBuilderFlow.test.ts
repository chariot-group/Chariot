import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type { BuilderAnswers, BuilderEvaluation, BuilderRuleset, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * Creation flow of the D&D 5e seed: Choices → recap → level pages → Ability scores → Skills → Proficiencies and
 * languages → Class options → Equipment → Spells → Details → Summary, each grant on the page of its kind.
 * @see FR-ruleset-character-builder — Creation flow, Grouped choices, Ability scores / Skills / Proficiencies pages
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

const evaluate = (answers: BuilderAnswers) =>
  evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr" } });

const field = (result: BuilderEvaluation, pageKey: string, fieldId: string) =>
  result.pages.find((page) => page.key === pageKey)?.fields.find((candidate) => candidate.id === fieldId);

/** Every offered grant id, per page. */
const grantsByPage = (result: BuilderEvaluation) =>
  Object.fromEntries(
    result.pages
      .map((page) => [page.key, page.fields.flatMap((candidate) => (candidate.grants ?? []).map((grant) => grant.id))])
      .filter(([, ids]) => ids.length),
  );

const drowFighter: BuilderAnswers = {
  race: "elf",
  identityChoices: { "elf-subrace": ["drow"] },
  class: "fighter",
  targetLevel: 1,
  background: "acolyte",
};

describe("builder creation flow — FR-ruleset-character-builder (Creation flow, Grouped choices)", () => {
  it("nominal: Elfe / Drow, Guerrier 1, Acolyte go through the grouped pages with their sources", () => {
    const result = evaluate(drowFighter);

    expect(result.pages.map((page) => page.key)).toEqual([
      "choices",
      "choices-overview",
      "ability-scores",
      "skills",
      "proficiencies",
      "options",
      "equipment",
      "details",
      "summary",
    ]);
    expect(grantsByPage(result)).toMatchObject({
      choices: ["elf-subrace"],
      skills: ["fighter-skills"],
      proficiencies: ["acolyte-languages"],
      options: ["fighter-fighting-style"],
    });
    expect(field(result, "choices-overview", "choicesOverview")?.overview?.map((block) => block.entry.key)).toEqual([
      "elf",
      "drow",
      "fighter",
      "acolyte",
    ]);
    // Proficiencies and languages: the languages already known are locked in the Acolyte language choice.
    const languageGrant = field(result, "proficiencies", "toolLanguageChoices")?.grants?.[0];
    expect(languageGrant?.acquired).toEqual({ common: ["Elfe"], elvish: ["Elfe"] });
    // Skills: the acquired ones and their source.
    const skills = field(result, "skills", "skillList")?.masteries ?? [];
    expect(skills.filter((row) => row.level > 0).map((row) => [row.entry.label, row.sources])).toEqual(
      expect.arrayContaining([
        ["Perception", ["Elfe"]],
        ["Perspicacité", ["Acolyte"]],
        ["Religion", ["Acolyte"]],
      ]),
    );
    expect(skills).toHaveLength(18);
  });

  it("edge: at level 4 the level pages come before Ability scores, the improvement applies to the score", () => {
    const result = evaluate({
      race: "human",
      class: "fighter",
      targetLevel: 4,
      background: "soldier",
      levelChoices: { "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] } },
    });
    const keys = result.pages.map((page) => page.key);

    expect(keys.indexOf("level-up:4")).toBeLessThan(keys.indexOf("ability-scores"));
    expect(keys.indexOf("choices-overview")).toBeLessThan(keys.indexOf("level-up:2"));
    expect(result.state.abilityBonuses).toMatchObject({ strength: 2 });
    // The level-1 fighter grants stay on their thematic pages, not on the level pages.
    expect(grantsByPage(result)["level-up:2"]).toBeUndefined();
    expect(grantsByPage(result).skills).toEqual(["fighter-skills"]);
  });

  it("edge: a class without option choices has no Class options page; the subrace stays on Choices", () => {
    const result = evaluate({ race: "dwarf", class: "wizard", targetLevel: 1, background: "sage" });

    expect(result.pages.map((page) => page.key)).not.toContain("options");
    expect(grantsByPage(result).choices).toEqual(["dwarf-subrace"]);
  });

  it("failure: no race, class nor background grant is offered twice or lost", () => {
    for (const answers of [
      drowFighter,
      { race: "half-elf", class: "rogue", targetLevel: 1, background: "criminal" },
      { race: "human", class: "ranger", targetLevel: 1, background: "outlander" },
    ] as BuilderAnswers[]) {
      const result = evaluate(answers);
      const offered = Object.values(grantsByPage(result)).flat();
      // Unconditional level-1 grants (a `when` grant, e.g. a multiclass skill, may rightly not apply).
      const owned = ["race", "class", "background"].flatMap((fieldId) => {
        const key = answers[fieldId];
        const entry = entries.find((candidate) => candidate.key === key);
        return (entry?.grants ?? [])
          .filter((grant) => (grant.level ?? 1) <= 1 && grant.when === undefined)
          .map((grant) => grant.id);
      });

      expect(new Set(offered).size).toBe(offered.length);
      for (const id of owned) expect(offered).toContain(id);
    }
  });
});

describe("builder imposed counts — FR-ruleset-character-builder (Suggested values, counts)", () => {
  const soldier: BuilderAnswers = { race: "human", class: "fighter", targetLevel: 1, background: "soldier" };
  const toolsPage = (answers: BuilderAnswers) => evaluate(answers).pages.find((page) => page.key === "proficiencies");

  it("nominal: once every tool and language is chosen, the page is complete", () => {
    const page = toolsPage({
      ...soldier,
      identityChoices: { "human-subrace": ["standard-human"] },
      toolLanguageChoices: { "human-language": ["dwarvish"], "soldier-tool": ["dice-set"] },
    });

    expect(page?.complete).toBe(true);
  });

  it("failure: a missing tool choice is an error that blocks « Next »", () => {
    const result = evaluate({ ...soldier, toolLanguageChoices: { "human-language": ["dwarvish"] } });

    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "count-not-reached", severity: "error", grantId: "soldier-tool" }),
    );
    expect(result.pages.find((page) => page.key === "proficiencies")?.complete).toBe(false);
  });

  it("edge: one choice too many is an error too", () => {
    const result = evaluate({
      ...soldier,
      toolLanguageChoices: { "human-language": ["dwarvish"], "soldier-tool": ["dice-set", "playing-card-set"] },
    });

    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "count-exceeded", severity: "error", grantId: "soldier-tool" }),
    );
  });
});

describe("builder pages without choice — FR-ruleset-character-builder (hideWhenEmpty, Aperçu)", () => {
  it("nominal: the page after the choices is named « Aperçu »", () => {
    const page = evaluate(drowFighter).pages.find((candidate) => candidate.key === "choices-overview");

    expect(page?.breadcrumb).toBe("Aperçu");
    expect(page?.title).toBe("Aperçu de ton personnage");
  });

  it("edge: the Skills page is hidden when no skill choice is offered (the list alone is nothing to choose)", () => {
    const withoutSkillChoices = structuredClone(ruleset);
    const skillsStep = withoutSkillChoices.flow.steps.find((step) => step.id === "skills")!;
    skillsStep.fields = skillsStep.fields.map((candidate) =>
      candidate.id === "skillChoices" ? { ...candidate, config: { optionTypes: ["none"] } } : candidate,
    );
    const result = evaluateBuilder({
      ruleset: withoutSkillChoices,
      entries,
      answers: drowFighter,
      context: { mode: "creation", locale: "fr" },
    });

    expect(result.pages.map((page) => page.key)).not.toContain("skills");
    expect(evaluate(drowFighter).pages.map((page) => page.key)).toContain("skills");
  });

  it("nominal: the racial bonus is in the state before any base score is set", () => {
    expect(evaluate(drowFighter).state.abilityBonuses).toMatchObject({ dexterity: 2, charisma: 1 });
  });
});

describe("builder ability choices — FR-ruleset-character-builder (Ability scores page)", () => {
  it("nominal: the ability choice card comes before the allocation table, and its bonus counts in the totals", () => {
    const result = evaluate({
      race: "half-elf",
      class: "fighter",
      targetLevel: 1,
      background: "soldier",
      abilityChoices: { "half-elf-abilities": ["strength", "constitution"] },
    });
    const page = result.pages.find((candidate) => candidate.key === "ability-scores");

    expect(page?.fields.map((candidate) => candidate.id).slice(0, 2)).toEqual(["abilityChoices", "abilityScores"]);
    expect(result.state.abilityBonuses).toMatchObject({ charisma: 2, strength: 1, constitution: 1 });
  });
});
