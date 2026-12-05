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
  raceChoices: { "elf-subrace": ["drow"] },
  class: "fighter",
  classLevels: 1,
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

  it("edge: at level 4 the level pages come right after Ability scores, the improvement applies to the score", () => {
    const result = evaluate({
      race: "human",
      class: "fighter",
      classLevels: 4,
      background: "soldier",
      levelChoices: { "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] } },
    });
    const keys = result.pages.map((page) => page.key);

    expect(keys.indexOf("ability-scores")).toBeLessThan(keys.indexOf("level-up:2"));
    expect(keys.indexOf("level-up:4")).toBeLessThan(keys.indexOf("skills"));
    expect(result.state.abilityBonuses).toMatchObject({ strength: 2 });
    // The level-1 fighter grants stay on their thematic pages, not on the level pages.
    expect(grantsByPage(result)["level-up:2"]).toBeUndefined();
    expect(grantsByPage(result).skills).toEqual(["fighter-skills"]);
  });

  it("edge: a class without option choices has no Class options page; the subrace stays on Choices", () => {
    const result = evaluate({ race: "dwarf", class: "wizard", classLevels: 1, background: "sage" });

    expect(result.pages.map((page) => page.key)).not.toContain("options");
    expect(grantsByPage(result).choices).toEqual(["dwarf-subrace"]);
  });

  it("failure: no race, class nor background grant is offered twice or lost", () => {
    for (const answers of [
      drowFighter,
      { race: "half-elf", class: "rogue", classLevels: 1, background: "criminal" },
      { race: "human", class: "ranger", classLevels: 1, background: "outlander" },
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
  const soldier: BuilderAnswers = { race: "human", class: "fighter", classLevels: 1, background: "soldier" };
  const toolsPage = (answers: BuilderAnswers) => evaluate(answers).pages.find((page) => page.key === "proficiencies");

  it("nominal: once every tool and language is chosen, the page is complete", () => {
    const page = toolsPage({
      ...soldier,
      raceChoices: { "human-subrace": ["standard-human"] },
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
      classLevels: 1,
      background: "soldier",
      abilityChoices: { "half-elf-abilities": ["strength", "constitution"] },
    });
    const page = result.pages.find((candidate) => candidate.key === "ability-scores");

    expect(page?.fields.map((candidate) => candidate.id).slice(0, 2)).toEqual(["abilityChoices", "abilityScores"]);
    expect(result.state.abilityBonuses).toMatchObject({ charisma: 2, strength: 1, constitution: 1 });
  });
});

describe("builder multiclass from Choices — FR-ruleset-character-builder (Multiclass in creation)", () => {
  const scores = (dexterity: number, wisdom: number) => ({
    method: "standardArray",
    scores: { strength: 15, dexterity, constitution: 12, intelligence: 10, wisdom, charisma: 8 },
  });
  const fighterRogue: BuilderAnswers = {
    race: "human",
    class: "fighter",
    classLevels: 3,
    secondClass: "rogue",
    secondClassLevels: 2,
    background: "soldier",
    abilityScores: scores(14, 13),
  };
  const levelClass = (result: BuilderEvaluation, level: number) =>
    field(result, `level-up:${level}`, "levelClass")?.value;

  it("nominal: Guerrier 3 + Roublard 2 gives level 5, pre-filled level pages and a Roublard overview block", () => {
    const result = evaluate(fighterRogue);

    expect(field(result, "choices", "targetLevel")?.value).toBe(5);
    expect([2, 3, 4, 5].map((level) => levelClass(result, level))).toEqual(["fighter", "fighter", "rogue", "rogue"]);
    expect(field(result, "choices-overview", "choicesOverview")?.overview?.map((block) => block.entry.key)).toContain(
      "rogue",
    );
    // The planned second class applies through its levels only: two rogue levels, no more.
    expect(result.state.classes).toMatchObject({ of: { fighter: 3, rogue: 2 } });
    // The class cards show the recommended abilities, never the multiclass prerequisite, checked or not.
    const classOptions = field(result, "choices", "class")?.options ?? [];
    expect(classOptions.find((option) => option.key === "fighter")?.hint).toBe(
      "Caractéristiques conseillées : Force ou Dextérité",
    );
    expect(classOptions.find((option) => option.key === "barbarian")?.hint).toBe("Caractéristique conseillée : Force");
    expect(field(result, "choices", "secondClass")?.options?.find((option) => option.key === "rogue")?.hint).toBe(
      undefined,
    );
  });

  it("edge: with 8 in Wisdom, Druide stays selectable on a level page with its prerequisite as a warning", () => {
    const result = evaluate({
      ...fighterRogue,
      secondClass: undefined,
      secondClassLevels: undefined,
      abilityScores: scores(14, 8),
      // « Multiclasser à ce niveau » checked: the other classes can take the level.
      multiclass: { "2": true },
    });
    const druid = field(result, "level-up:2", "levelClass")?.options?.find((option) => option.key === "druid");

    expect(field(result, "choices", "targetLevel")?.value).toBe(3);
    expect(druid?.disabled).toBeUndefined();
    expect(druid?.warning).toBe("13 en Sagesse conseillé pour multiclasser");
    // Fighter alone: every class is offered (raise the fighter or add a class).
    expect(field(result, "level-up:2", "levelClass")?.options?.length).toBeGreaterThan(2);
  });

  const levelPages = (result: BuilderEvaluation) =>
    result.pages.filter((page) => page.stepId === "level-up").map((page) => page.index);

  it("nominal: a total level above 20 stops the level pages at 20", () => {
    const result = evaluate({ ...fighterRogue, classLevels: 15, secondClassLevels: 8 });

    expect(field(result, "choices", "targetLevel")?.value).toBe(23);
    expect(levelPages(result).at(-1)).toBe(20);
  });

  it("edge: 25 typed by hand in a single class still stops the level pages at 20", () => {
    const result = evaluate({ ...fighterRogue, secondClass: undefined, secondClassLevels: undefined, classLevels: 25 });

    expect(field(result, "choices", "targetLevel")?.value).toBe(25);
    expect(levelPages(result).at(-1)).toBe(20);
    expect(result.pages.find((page) => page.key === "choices")?.complete).toBe(false);
  });

  it("edge: a total level of exactly 20 gives the level pages 2 to 20", () => {
    const result = evaluate({ ...fighterRogue, classLevels: 12, secondClassLevels: 8 });

    expect(levelPages(result)).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
  });

  it("failure: a total level above 20 keeps its error on Choices", () => {
    const result = evaluate({ ...fighterRogue, classLevels: 15, secondClassLevels: 8 });

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        fieldId: "targetLevel",
        severity: "error",
        message: "Le niveau total ne peut pas dépasser 20.",
      }),
    );
    expect(result.pages.find((page) => page.key === "choices")?.complete).toBe(false);
  });

  it("nominal: on a level page every class shows its recommended abilities, never « Nécessite »", () => {
    const result = evaluate({ ...fighterRogue, secondClass: undefined, secondClassLevels: undefined });
    const options = field(result, "level-up:2", "levelClass")?.options ?? [];

    expect(options.find((option) => option.key === "fighter")?.hint).toBe(
      "Caractéristiques conseillées : Force ou Dextérité",
    );
    expect(options.find((option) => option.key === "rogue")?.hint).toBe("Caractéristique conseillée : Dextérité");
    expect(options.map((option) => option.warning ?? "").join(" ")).not.toContain("Nécessite");
  });

  it("edge: the starting class's unmet prerequisite never shows on another class, nor on a class already taken", () => {
    // Barbare with 8 in Force (its own prerequisite unmet) and 15 in Dextérité.
    const result = evaluate({
      race: "human",
      class: "barbarian",
      classLevels: 2,
      background: "soldier",
      abilityScores: {
        method: "standardArray",
        scores: { strength: 8, dexterity: 15, constitution: 14, intelligence: 10, wisdom: 12, charisma: 13 },
      },
      multiclass: { "2": true },
    });
    const options = field(result, "level-up:2", "levelClass")?.options ?? [];
    const option = (key: string) => options.find((candidate) => candidate.key === key);

    // Roublard: its own 13 in Dextérité is met, so no warning (the Barbare's Force is reported on Ability scores).
    expect(option("rogue")?.warning).toBeUndefined();
    expect(option("rogue")?.hint).toBe("Caractéristique conseillée : Dextérité");
    // The class already taken never warns; a class whose own prerequisite is unmet does.
    expect(option("barbarian")?.warning).toBeUndefined();
    expect(option("wizard")?.warning).toBe("13 en Intelligence conseillé pour multiclasser");
  });

  it("edge: with two classes planned, the level pages offer only those two classes", () => {
    const result = evaluate(fighterRogue);

    expect(
      field(result, "level-up:2", "levelClass")
        ?.options?.map((option) => option.key)
        .sort(),
    ).toEqual(["fighter", "rogue"]);
  });

  it("failure: Roublard planned with 10 in Dexterity warns on Ability scores without blocking « Next »", () => {
    const result = evaluate({ ...fighterRogue, abilityScores: scores(10, 13) });
    const issue = result.issues.find(
      (candidate) => candidate.fieldId === "abilityScores" && candidate.code === "validation-failed",
    );

    expect(issue?.message).toBe(
      "Guerrier : 13 en Force ou en Dextérité conseillé pour multiclasser · Roublard : 13 en Dextérité conseillé pour multiclasser.",
    );
    expect(issue?.severity).toBe("warning");
    expect(result.pages.find((page) => page.key === "ability-scores")?.complete).toBe(true);
  });
});

describe("Choices page order — FR-ruleset-character-builder (Choices page order)", () => {
  const choiceFieldIds = (result: BuilderEvaluation) =>
    result.pages.find((page) => page.key === "choices")?.fields.map((candidate) => candidate.id) ?? [];

  it("nominal: the subrace comes right under the race, before the classes and the background", () => {
    const result = evaluate(drowFighter);
    const ids = choiceFieldIds(result);

    expect(ids.indexOf("raceChoices")).toBe(ids.indexOf("race") + 1);
    expect(ids.indexOf("raceChoices")).toBeLessThan(ids.indexOf("class"));
    expect(ids.indexOf("raceChoices")).toBeLessThan(ids.indexOf("background"));
    expect(field(result, "choices", "raceChoices")?.grants?.map((grant) => grant.id)).toEqual(["elf-subrace"]);
    // The class and background choices stay in « Précisions », without the subrace.
    expect(field(result, "choices", "identityChoices")?.grants?.map((grant) => grant.id) ?? []).not.toContain(
      "elf-subrace",
    );
  });

  it("edge: a race without subrace gives no race choice (no empty card)", () => {
    const result = evaluate({ ...drowFighter, race: "half-orc", raceChoices: {} });

    expect(field(result, "choices", "raceChoices")?.grants ?? []).toEqual([]);
  });

  it("failure guard: changing the race drops the subrace chosen for the previous one, with a warning", () => {
    const result = evaluate({ ...drowFighter, race: "dwarf" });

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "answer-dropped",
          fieldId: "raceChoices",
          grantId: "elf-subrace",
          severity: "warning",
        }),
      ]),
    );
    expect(field(result, "choices", "raceChoices")?.value).not.toHaveProperty("elf-subrace");
  });
});
