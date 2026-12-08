import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import { answersFromSheet } from "@/lib/characterBuilder/sheetImport";
import { planLevelUp } from "@/lib/characterBuilder/levelUpPreview";
import type { BuilderRuleset, RulesetEntry } from "@/lib/rulesetEngine/types";
import type { Player } from "@/types/character";

/** @see FR-character-level-up-draft — Character without stored answers */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

/** A level-3 Hill Dwarf Champion Fighter typed by hand (French labels, sheet class names). */
const handMadeSheet = (overrides: Record<string, unknown> = {}) => ({
  progression: { level: 3, experience: 0 },
  profile: { race: "Nain", subrace: "Nain des collines", history: "Soldat", alignment: "Lawful Good" },
  class: [{ name: "Fighter", subclass: "Champion", level: 3, hitDice: 10 }],
  stats: {
    maxHitPoints: 34,
    currentHitPoints: 30,
    proficiencyBonus: 2,
    abilityScores: { strength: 16, dexterity: 14, constitution: 16, intelligence: 8, wisdom: 13, charisma: 10 },
  },
  abilities: [],
  actions: [],
  spellcasting: [],
  ...overrides,
});

const rebuild = (sheet = handMadeSheet()) => answersFromSheet({ ruleset, entries, sheet, locale: "fr", level: 3 });

describe("answersFromSheet on the dnd5e-2014 seed — FR-character-level-up-draft", () => {
  it("nominal: race, subrace, class, level, subclass and background are matched by label or sheet name", () => {
    const result = rebuild();
    if (!result.ok) throw new Error(JSON.stringify(result));

    expect(result.ignored).toEqual([]);
    expect(result.answers).toMatchObject({
      race: "dwarf",
      raceChoices: { "dwarf-subrace": ["hill-dwarf"] },
      class: "fighter",
      classLevels: 3,
      background: "soldier",
    });
    const levelThree = (result.answers.levelChoices as Record<string, Record<string, string[]>>)["3"];
    expect(Object.values(levelThree)).toEqual([["champion"]]);
  });

  it("edge (scores): racial bonuses are removed from the base so the projection equals the sheet", () => {
    const result = rebuild();
    if (!result.ok) throw new Error("rebuild failed");

    expect(result.answers.abilityScores).toMatchObject({
      method: "roll",
      scores: { constitution: 14, wisdom: 12, strength: 16 },
    });
    const projected = evaluateBuilder({
      ruleset,
      entries,
      answers: result.answers,
      context: { mode: "creation", locale: "fr", targetLevel: 3 },
    }).sheet as { stats: { abilityScores: Record<string, number> } };
    expect(projected.stats.abilityScores).toEqual(handMadeSheet().stats.abilityScores);
  });

  it("nominal: the rebuilt answers drive a level-up to 4 whose gains are added to the hand-made sheet", () => {
    const result = rebuild();
    if (!result.ok) throw new Error("rebuild failed");
    const levelUp = evaluateBuilder({
      ruleset,
      entries,
      answers: {},
      savedAnswers: result.answers,
      context: { mode: "levelUp", locale: "fr", currentLevel: 3, targetLevel: 4 },
    });
    expect(levelUp.pages.map((page) => page.key)).toContain("level-up:4");

    const plan = planLevelUp({
      ruleset,
      entries,
      locale: "fr",
      savedAnswers: result.answers,
      draftAnswers: {
        hitPoints: { "4": 7 },
        levelChoices: { "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] } },
      },
      baseLevel: 3,
      character: handMadeSheet() as unknown as Partial<Player>,
    });
    if (!plan.ok) throw new Error("incomplete level page");

    expect(plan.gains.sheet.class?.[0]).toMatchObject({ name: "Fighter", level: 4, subclass: "Champion" });
    expect(plan.gains.sheet.stats?.abilityScores?.strength).toBe(18);
    // 7 entered + the Hill Dwarf +1 per level, added to the sheet values (not reset).
    expect(plan.gains.sheet.stats).toMatchObject({ maxHitPoints: 42, currentHitPoints: 38 });
    expect(plan.builderAnswers).toMatchObject({ race: "dwarf", hitPoints: { "4": 7 } });
  });

  it("edge (homebrew data): an unknown race, sub-race and background are ignored and the class still levels up", () => {
    const sheet = handMadeSheet({ profile: { race: "Forgelier", subrace: "Rouge", history: "Idiot du village" } });
    const result = rebuild(sheet);
    if (!result.ok) throw new Error(JSON.stringify(result));

    expect(result.ignored).toEqual([
      { value: "Forgelier", type: "race" },
      { value: "Rouge", type: "subrace" },
      { value: "Idiot du village", type: "background" },
    ]);
    expect(result.answers).not.toHaveProperty("race");
    expect(result.answers).not.toHaveProperty("background");
    expect(result.answers).toMatchObject({ class: "fighter", classLevels: 3 });
    // No racial bonus to remove: the base scores are the sheet scores.
    expect(result.answers.abilityScores).toMatchObject({ scores: sheet.stats.abilityScores });

    const plan = planLevelUp({
      ruleset,
      entries,
      locale: "fr",
      savedAnswers: result.answers,
      draftAnswers: {
        hitPoints: { "4": 7 },
        levelChoices: { "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] } },
      },
      baseLevel: 3,
      character: sheet as unknown as Partial<Player>,
    });
    if (!plan.ok) throw new Error("incomplete level page");
    expect(plan.gains.sheet.class?.[0]).toMatchObject({ name: "Fighter", level: 4 });
    // Only the 7 entered: no Hill Dwarf bonus without a recognized race.
    expect(plan.gains.sheet.stats).toMatchObject({ maxHitPoints: 41, currentHitPoints: 37 });
  });

  it("failure: a homebrew class matches no entry and blocks the level-up", () => {
    const sheet = handMadeSheet({ class: [{ name: "Artificier des brumes", level: 3, hitDice: 8 }] });
    expect(rebuild(sheet)).toEqual({ ok: false, reason: "unmatched", value: "Artificier des brumes" });
  });

  it("guard: a ruleset without sheetImport cannot rebuild a character", () => {
    expect(
      answersFromSheet({ ruleset: { ...ruleset, data: {} }, entries, sheet: handMadeSheet(), locale: "fr", level: 3 }),
    ).toEqual({ ok: false, reason: "no-import" });
  });
});
