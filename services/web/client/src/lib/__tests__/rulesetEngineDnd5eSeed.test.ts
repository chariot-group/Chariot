import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { calculateAbilityBonus } from "@/utils/global.utils";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import type {
  BuilderAnswers,
  BuilderContext,
  BuilderEvaluation,
  BuilderRuleset,
  RulesetEntry,
} from "@/lib/rulesetEngine/types";

/**
 * The generic engine on the real `dnd5e-2014` seed of the adventure service (read from the repository).
 * @see FR-ruleset-character-builder — Engine delivery stages (stage 3)
 */

const SEED_DIR = path.resolve(__dirname, "../../../../../adventure/api/src/seeder/rulesets/dnd5e-2014");
const ruleset = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "ruleset.json"), "utf8")) as BuilderRuleset;
const entries = fs
  .readdirSync(path.join(SEED_DIR, "entries"))
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, "entries", file), "utf8")) as RulesetEntry[]);

const fighterAnswers: BuilderAnswers = {
  race: "dwarf",
  raceChoices: { "dwarf-subrace": ["hill-dwarf"] },
  class: "fighter",
  classLevels: 1,
  skillChoices: { "fighter-skills": ["athletics", "perception"] },
  otherChoices: { "fighter-fighting-style": ["fighting-style-archery"] },
  abilityScores: {
    method: "standardArray",
    scores: { strength: 15, dexterity: 13, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 },
  },
  background: "soldier",
  equipmentPack: "fighter-starting-equipment",
  equipmentChoices: { "fighter-equipment-armor": ["fighter-equipment-leather-longbow"] },
  firstname: "Thorin",
  alignment: "lawful-good",
};

const evaluate = (answers: BuilderAnswers, context: Partial<BuilderContext> = {}): BuilderEvaluation =>
  evaluateBuilder({ ruleset, entries, answers, context: { mode: "creation", locale: "fr", ...context } });

/**
 * Errors other than a count not reached: these projection tests do not fill every secondary choice (tools, equipment,
 * maneuvers…); the imposed counts are covered by characterBuilderFlow.test.ts.
 */
const errors = (result: BuilderEvaluation) =>
  result.issues.filter((issue) => issue.severity === "error" && issue.code !== "count-not-reached");
const sheet = (result: BuilderEvaluation) =>
  result.sheet as {
    profile: Record<string, unknown>;
    class: Record<string, unknown>[];
    stats: Record<string, Record<string, unknown> & unknown>;
    abilities: { name: string; counterMax?: number; counterResetsOnShortRest?: boolean }[];
    actions: Record<string, unknown>[];
    treasure: { equipment: string };
    progression: Record<string, unknown>;
  };
const levelGrants = (result: BuilderEvaluation, level: number) =>
  result.pages
    .find((page) => page.key === `level-up:${level}`)
    ?.fields.find((field) => field.id === "levelChoices")
    ?.grants?.map((grant) => grant.id);

describe("dnd5e-2014 seed on the generic engine — FR-ruleset-character-builder (stage 3)", () => {
  it("nominal: a level-1 Hill Dwarf Fighter projects a complete sheet in the user's locale", () => {
    const result = evaluate(fighterAnswers);
    const { profile, stats, abilities, actions, treasure, progression } = sheet(result);

    expect(errors(result)).toEqual([]);
    expect(profile).toMatchObject({ race: "Nain", subrace: "Nain des collines", history: "Soldat" });
    expect(stats.abilityScores).toMatchObject({ constitution: 16, wisdom: 13 });
    expect(stats.masteriesAbility).toMatchObject({ strength: true, constitution: true, dexterity: false });
    expect(stats.masteries).toMatchObject({ athletics: 2, perception: 2 });
    expect(stats.proficiencyBonus).toBe(2);
    // 10 (hit die) + 3 (CON 16) + 1 (hill dwarf toughness)
    expect(stats.maxHitPoints).toBe(14);
    expect(sheet(result).class).toEqual([{ name: "Fighter", level: 1, hitDice: 10, hitDiceRemaining: 1 }]);
    expect(abilities.find((ability) => ability.name === "Second souffle")).toMatchObject({
      counterMax: 1,
      counterResetsOnShortRest: true,
    });
    expect(abilities.map((ability) => ability.name)).not.toContain("Fougue");
    // Longbow: ranged, DEX 13 (+1) + proficiency 2
    expect(actions).toEqual([
      expect.objectContaining({
        attackAbility: "dexterity",
        attackBonus: 3,
        damage: [expect.objectContaining({ dice: "1d8" })],
      }),
    ]);
    expect(treasure.equipment).toContain("20 × Flèches");
    expect(progression).toEqual({ level: 1, experience: 0 });
  });

  it("edge: the optional photo opens the Details « Identité » card, never blocks the page and is not projected", () => {
    const result = evaluate(fighterAnswers);
    const details = result.pages.find((page) => page.stepId === "details");
    expect(details?.fields[0]).toMatchObject({ id: "avatar", type: "avatar", required: false, value: null });
    expect(details?.cards.find((card) => card.id === "identity")?.fields[0]).toBe("avatar");
    expect(details?.complete).toBe(true);
    expect(result.issues.filter((issue) => issue.fieldId === "avatar")).toEqual([]);
    expect(result.sheet).not.toHaveProperty("avatar");
  });

  it("edge: a level-5 Fighter gets the subclass grant on page 3 and the ASI grant on page 4", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 5,
      levelChoices: { "3": { "fighter-subclass": ["battle-master"] } },
    });

    expect(levelGrants(result, 2)).toEqual([]);
    expect(levelGrants(result, 3)).toEqual(["fighter-subclass", "maneuvers-3", "student-of-war-tool"]);
    expect(levelGrants(result, 4)).toEqual(["fighter-asi-4"]);
    expect(levelGrants(result, 5)).toEqual([]);
    expect(sheet(result).class).toEqual([
      { name: "Fighter", level: 5, hitDice: 10, hitDiceRemaining: 5, subclass: "Maître de guerre" },
    ]);
    expect(sheet(result).progression).toEqual({ level: 5, experience: 6500 });
    expect(errors(result)).toEqual([]);
  });

  it("edge: the same ability score improvement taken at levels 4 and 6 offers its ability choice twice", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 6,
      levelChoices: {
        "4": { "fighter-asi-4": ["asi-plus-two"], "asi-plus-two-ability": ["strength"] },
        "6": { "fighter-asi-6": ["asi-plus-two"], "asi-plus-two-ability": ["dexterity"] },
      },
    });

    expect(levelGrants(result, 6)).toEqual(["fighter-asi-6", "asi-plus-two-ability"]);
    expect(sheet(result).stats.abilityScores).toMatchObject({ strength: 17, dexterity: 15 });
  });

  it("edge: a Fighter 4 / Rogue 1 only gets the multiclass proficiencies of the rogue", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 5,
      levelClass: { "5": "rogue" },
      multiclass: { "5": true },
    });
    const { stats } = sheet(result);

    expect(errors(result)).toEqual([]);
    expect(sheet(result).class.map(({ name, level }) => ({ name, level }))).toEqual([
      { name: "Fighter", level: 4 },
      { name: "Rogue", level: 1 },
    ]);
    expect(stats.masteriesAbility).toMatchObject({ dexterity: false, intelligence: false });
    expect(stats.tools).toContain("Outils de voleur");
    // The Skills page comes before the level pages (decision 2026-12-10): the level-1 multiclass skill of the rogue
    // is on the level page that takes the rogue, never on the Skills page.
    expect(
      result.pages
        .find((page) => page.key === "skills")
        ?.fields.find((f) => f.id === "skillChoices")
        ?.grants?.map((g) => g.id),
    ).not.toContain("rogue-multiclass-skill");
    expect(levelGrants(result, 5)).toContain("rogue-multiclass-skill");
  });

  it("edge: in levelUp mode the saved creation is replayed and only the new level is shown", () => {
    const savedAnswers = { ...fighterAnswers, classLevels: 4, hitPoints: { "2": 6, "3": 6, "4": 6 } };
    const result = evaluateBuilder({
      ruleset,
      entries,
      savedAnswers,
      answers: { hitPoints: { "5": 9 } },
      context: { mode: "levelUp", locale: "fr", currentLevel: 4, targetLevel: 5 },
    });

    expect(result.pages.map((page) => page.key)).toEqual(["level-up:5", "summary"]);
    expect(sheet(result).class).toEqual([expect.objectContaining({ name: "Fighter", level: 5 })]);
    // 14 at level 1, then 6 + 6 + 6 + 9 and the hill dwarf toughness per level
    expect(sheet(result).stats.maxHitPoints).toBe(14 + 27 + 4);
  });

  it("failure: a second class without 13 in its primary ability is taken without any prerequisite warning", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 2,
      levelClass: { "2": "wizard" },
      multiclass: { "2": true },
    });
    const options = result.pages
      .find((page) => page.key === "level-up:2")
      ?.fields.find((candidate) => candidate.id === "levelClass")?.options;
    const wizard = options?.find((option) => option.key === "wizard");

    expect(options?.find((option) => option.key === "fighter")?.warning).toBeUndefined();
    expect(wizard?.disabled).toBeUndefined();
    // Decision 2026-12-10 (ticket #1537): no multiclass prerequisite is ever shown, on the card or on the field.
    expect(wizard?.warning).toBeUndefined();
    expect(result.issues.filter((issue) => issue.fieldId === "levelClass")).toEqual([]);
    expect(JSON.stringify(result.issues)).not.toContain("conseillé pour multiclasser");
    expect(sheet(result).class.map(({ name, level }) => ({ name, level }))).toEqual([
      { name: "Fighter", level: 1 },
      { name: "Wizard", level: 1 },
    ]);
  });

  it("failure: a third class is not offered", () => {
    const result = evaluate({
      ...fighterAnswers,
      abilityScores: {
        method: "standardArray",
        scores: { strength: 15, dexterity: 13, constitution: 12, intelligence: 14, wisdom: 8, charisma: 10 },
      },
      classLevels: 3,
      levelClass: { "2": "rogue", "3": "wizard" },
      multiclass: { "2": true, "3": true },
    });

    const levelOptions = (level: number) =>
      result.pages
        .find((page) => page.key === `level-up:${level}`)
        ?.fields.find((candidate) => candidate.id === "levelClass")
        ?.options?.map((option) => option.key);

    // Level 2: the rogue (13 in Dexterity) is offered; level 3: only the two classes already taken.
    expect(levelOptions(2)).toContain("rogue");
    expect(levelOptions(3)?.sort()).toEqual(["fighter", "rogue"]);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "answer-dropped", fieldId: "levelClass", index: 3 }),
    );
  });
});

describe("dnd5e-2014 spellcasting on the generic engine — FR-ruleset-character-builder (stage 4)", () => {
  const spell = (name: string, level: number) => ({ source: "manual" as const, name, level });
  const scores = (values: number[]) => ({
    method: "standardArray",
    scores: Object.fromEntries(
      ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"].map((ability, i) => [
        ability,
        values[i],
      ]),
    ),
  });
  const casterBase: BuilderAnswers = {
    background: "soldier",
    firstname: "Ilyra",
    alignment: "true-neutral",
    race: "human",
  };
  type Block = {
    className: string;
    ability?: string;
    saveDC?: number;
    attackBonus?: number;
    isInnate?: boolean;
    spells: unknown[];
    spellSlotsByLevel?: Record<string, { total: number; used: number }>;
  };
  const blocks = (result: BuilderEvaluation) => (result.sheet.spellcasting ?? []) as Block[];
  const expectedCount = (result: BuilderEvaluation, pageKey: string, fieldId: string) =>
    result.pages.find((page) => page.key === pageKey)?.fields.find((field) => field.id === fieldId)?.expectedCount;

  it("nominal: a level-3 High Elf Wizard gets a wizard block with slots on spell levels only, and an innate block", () => {
    const result = evaluate({
      ...casterBase,
      race: "elf",
      raceChoices: { "elf-subrace": ["high-elf"] },
      class: "wizard",
      classLevels: 3,
      abilityScores: scores([13, 14, 12, 15, 10, 8]),
      racialCantrip: [spell("Light", 0)],
      cantrips: [spell("Fire Bolt", 0), spell("Mage Hand", 0), spell("Prestidigitation", 0)],
      spells: [spell("Magic Missile", 1), spell("Shield", 1)],
      levelSpells: { "3": [spell("Misty Step", 2)] },
    });

    expect(errors(result)).toEqual([]);
    // INT 15 + 1 (high elf) = 16: +3; proficiency 2
    expect(blocks(result)[0]).toMatchObject({
      className: "Wizard",
      ability: "intelligence",
      saveDC: 13,
      attackBonus: 5,
      spellSlotsByLevel: { "1": { total: 4, used: 0 }, "2": { total: 2, used: 0 } },
    });
    expect(Object.keys(blocks(result)[0].spellSlotsByLevel ?? {})).toEqual(["1", "2"]);
    expect(blocks(result)[0].spells).toHaveLength(6);
    expect(blocks(result)[1]).toMatchObject({ className: "Elfe", isInnate: true, spells: [spell("Light", 0)] });
    expect(expectedCount(result, "spells", "spells")).toBe(6);
  });

  it("nominal: a prepared caster is suggested max(1, modifier + level) spells", () => {
    const result = evaluate({
      ...casterBase,
      class: "cleric",
      classLevels: 1,
      abilityScores: scores([13, 10, 14, 8, 15, 12]),
    });

    // WIS 15 (no human subrace chosen, so no racial bonus): +2, cleric level 1
    expect(expectedCount(result, "spells", "spells")).toBe(3);
    expect(blocks(result)).toEqual([expect.objectContaining({ className: "Cleric", ability: "wisdom", spells: [] })]);
    expect(blocks(result)[0].spellSlotsByLevel).toBeUndefined();
  });

  it("edge: a Paladin 2 / Sorcerer 3 gets the multiclass slots of caster level 4 on the first block only", () => {
    const result = evaluate({
      ...casterBase,
      class: "paladin",
      classLevels: 5,
      abilityScores: scores([15, 8, 12, 10, 13, 14]),
      levelClass: { "3": "sorcerer", "4": "sorcerer", "5": "sorcerer" },
      multiclass: { "3": true },
      levelSpells: { "2": [spell("Bless", 1)], "5": [spell("Mirror Image", 2)] },
    });

    expect(errors(result)).toEqual([]);
    expect(blocks(result).map((block) => [block.className, block.spellSlotsByLevel])).toEqual([
      ["Paladin", { "1": { total: 4, used: 0 }, "2": { total: 3, used: 0 } }],
      ["Sorcerer", undefined],
    ]);
  });

  it("edge: a Warlock 2 / Sorcerer 1 keeps its pact slots, the sorcerer its own table", () => {
    const result = evaluate({
      ...casterBase,
      class: "warlock",
      classLevels: 3,
      abilityScores: scores([8, 13, 12, 10, 14, 15]),
      spells: [spell("Hex", 1)],
      levelClass: { "3": "sorcerer" },
      multiclass: { "3": true },
      levelSpells: { "3": [spell("Shield", 1)] },
    });

    expect(blocks(result).map((block) => [block.className, block.spellSlotsByLevel])).toEqual([
      ["Warlock", { "1": { total: 2, used: 0 } }],
      ["Sorcerer", { "1": { total: 2, used: 0 } }],
    ]);
  });

  it("edge: a level without new spell shows no spell choice (never « 0 / 0 »)", () => {
    // Ranger: 3 spells known at levels 3 and 4, so level 4 learns none.
    const result = evaluate({
      ...casterBase,
      class: "ranger",
      classLevels: 4,
      abilityScores: scores([12, 15, 13, 8, 14, 10]),
    });
    const levelFields = (level: number) =>
      result.pages.find((page) => page.key === `level-up:${level}`)?.fields.map((field) => field.id);

    expect(levelFields(3)).toContain("levelSpells");
    expect(levelFields(4)).not.toContain("levelSpells");
  });

  it("edge: a Fighter 3 Eldritch Knight gets a fighter block with INT and 2 level-1 slots", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 3,
      abilityScores: scores([15, 13, 14, 12, 10, 8]),
      levelChoices: { "3": { "fighter-subclass": ["eldritch-knight"] } },
      levelCantrips: { "3": [spell("Booming Blade", 0), spell("Light", 0)] },
      levelSpells: { "3": [spell("Shield", 1)] },
    });

    expect(expectedCount(result, "level-up:3", "levelCantrips")).toBe(2);
    expect(expectedCount(result, "level-up:3", "levelSpells")).toBe(3);
    expect(blocks(result)).toEqual([
      expect.objectContaining({
        className: "Fighter",
        ability: "intelligence",
        spellSlotsByLevel: { "1": { total: 2, used: 0 } },
      }),
    ]);
  });

  it("failure: a character without spellcasting class or racial spell gets no spellcasting block", () => {
    const result = evaluate({ ...fighterAnswers, race: "human", raceChoices: {} });

    expect(result.sheet.spellcasting).toEqual([]);
  });
});

describe("dnd5e-2014 equipment packs — FR-ruleset-character-builder (Equipment page)", () => {
  const withoutEquipment: BuilderAnswers = Object.fromEntries(
    Object.entries(fighterAnswers).filter(([fieldId]) => !fieldId.startsWith("equipment")),
  );
  const equipmentPage = (result: BuilderEvaluation) => result.pages.find((page) => page.key === "equipment");
  const packField = (result: BuilderEvaluation) =>
    equipmentPage(result)?.fields.find((field) => field.id === "equipmentPack");
  const choiceGrants = (result: BuilderEvaluation) =>
    equipmentPage(result)?.fields.find((field) => field.id === "equipmentChoices")?.grants ?? [];

  it("nominal: a Fighter is offered Pack A (suggested), Pack B and Choix manuel; Pack A gives its contents", () => {
    const result = evaluate(withoutEquipment);
    const field = packField(result);

    expect(field?.options?.map((option) => option.label)).toEqual(["Pack A", "Pack B", "Choix manuel"]);
    expect(field?.value).toBe("fighter-equipment-pack-a");
    expect(field?.options?.[0].hint).toContain("Cotte de mailles");
    // Given lines are never choice cards; the martial weapon of « une arme de guerre et un bouclier » stays a choice.
    expect(choiceGrants(result).map((grant) => grant.id)).toEqual(["fighter-martial-1"]);
    // A given line never raises a count issue.
    expect(result.issues.filter((issue) => issue.grantId?.endsWith("-pack-a"))).toEqual([]);
    const equipment = sheet(result).treasure.equipment;
    expect(equipment).toContain("Cotte de mailles");
    expect(equipment).toContain("Sac d'exploration souterraine");
    expect(equipment).not.toContain("Sac d'explorateur");
  });

  it("edge: Choix manuel shows every line; a Rogue third pack (explorer's) is only offered there", () => {
    const manual = evaluate({ ...withoutEquipment, equipmentPack: "fighter-starting-equipment" });
    expect(choiceGrants(manual).map((grant) => grant.id)).toEqual([
      "fighter-equipment-armor",
      "fighter-equipment-weapons",
      "fighter-equipment-ranged",
      "fighter-pack",
    ]);

    const packs = entries.filter((entry) => entry.type === "equipment-pack" && entry.parentKey === "rogue");
    const given = (key: string) =>
      packs.find((entry) => entry.key === key)?.grants?.flatMap((grant) => grant.from.keys ?? []) ?? [];
    expect(given("rogue-equipment-pack-a")).not.toContain("explorers-pack");
    expect(given("rogue-equipment-pack-b")).not.toContain("explorers-pack");
    expect(given("rogue-starting-equipment")).toContain("explorers-pack");
  });

  it("failure: switching from Choix manuel to Pack B drops the line answers with a warning, never applied", () => {
    const result = evaluate({
      ...withoutEquipment,
      equipmentPack: "fighter-equipment-pack-b",
      equipmentChoices: {
        "fighter-equipment-armor": ["fighter-equipment-chain-mail"],
      },
    });

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        fieldId: "equipmentChoices",
        code: "answer-dropped",
        grantId: "fighter-equipment-armor",
      }),
    );
    expect(sheet(result).treasure.equipment).not.toContain("Cotte de mailles");
    expect(errors(result).filter((issue) => issue.fieldId?.startsWith("equipment"))).toEqual([]);
  });
});

describe("dnd5e-2014 level gains — FR-ruleset-character-builder (Fields: levelGains)", () => {
  const gains = (result: BuilderEvaluation, level: number) =>
    result.pages.find((page) => page.key === `level-up:${level}`)?.fields.find((field) => field.id === "levelGains")
      ?.gains;
  const featureLabels = (result: BuilderEvaluation, level: number) =>
    gains(result, level)?.features.map((feature) => feature.label);

  it("nominal: each level page starts with the class taking the level, its choices, then what it brings last", () => {
    const result = evaluate({ ...fighterAnswers, classLevels: 5 });
    const page2 = result.pages.find((page) => page.key === "level-up:2");

    // « Multiclasser à ce niveau » (unchecked), the class (pre-filled), every choice, then the gains last.
    expect(page2?.fields[0]).toMatchObject({ id: "multiclass", type: "checkbox", value: false });
    expect(page2?.fields[1]).toMatchObject({ id: "levelClass", value: "fighter" });
    expect(page2?.fields.at(-1)).toMatchObject({ id: "levelGains", label: "Ce que tu gagnes au niveau 2" });
    expect(page2?.fields.slice(2).map((field) => field.id)).not.toContain("levelClass");
    expect(featureLabels(result, 2)).toEqual(["Fougue"]);
    expect(gains(result, 2)?.features[0].description).toBeTruthy();
    expect(gains(result, 2)?.facts).toEqual([{ id: "hitDie", label: "Dé de vie", format: "die", value: 10 }]);
    expect(featureLabels(result, 5)).toEqual(["Attaque supplémentaire"]);
    expect(gains(result, 5)?.facts).toContainEqual({
      id: "proficiencyBonus",
      label: "Bonus de maîtrise",
      format: "bonus",
      value: 3,
      previous: 2,
    });
    expect(gains(result, 4)?.facts.map((fact) => fact.id)).toEqual(["hitDie"]);
    expect(errors(result)).toEqual([]);
  });

  it("edge: a class taken in multiclass and a subclass chosen on the page show their own gains, once", () => {
    const result = evaluate({
      ...fighterAnswers,
      classLevels: 4,
      levelClass: { "4": "rogue" },
      multiclass: { "4": true },
      levelChoices: { "3": { "fighter-subclass": ["champion"] } },
    });

    // The class changed on the page: the gains at the bottom follow the chosen class.
    const page4 = result.pages.find((page) => page.key === "level-up:4");
    expect(page4?.fields.slice(0, 2).map((field) => [field.id, field.value ?? null])).toEqual([
      ["multiclass", true],
      ["levelClass", "rogue"],
    ]);
    expect(page4?.fields.at(-1)?.id).toBe("levelGains");
    const rogue = gains(result, 4);
    expect(rogue?.entries.map(({ entry }) => entry.key)).toEqual(["rogue"]);
    const factIds = rogue?.entries[0].facts.map((fact) => fact.id);
    expect(factIds).toContain("armors");
    expect(factIds).not.toContain("savingThrows");
    expect(rogue?.features.map((feature) => feature.key)).toEqual(
      expect.arrayContaining(["sneak-attack", "rogue-expertise", "thieves-cant-feature"]),
    );
    expect(rogue?.facts.find((fact) => fact.id === "hitDie")?.value).toBe(8);
    // Level 3: the subclass chosen on the page brings its level-3 feature, labelled with the subclass.
    const champion = gains(result, 3)?.features.find((feature) => feature.via === "Champion");
    expect(champion?.label).toBe("Critique amélioré");
    // A feature gained on an earlier page is never repeated.
    const all = [2, 3, 4].flatMap((level) => gains(result, level)?.features.map((feature) => feature.key) ?? []);
    expect(new Set(all).size).toBe(all.length);
  });

  it("failure: a level page with no new feature lists no feature, and a class already taken is not new", () => {
    const result = evaluate({ ...fighterAnswers, classLevels: 4 });

    expect(gains(result, 4)?.features.map((feature) => feature.label)).not.toContain("Fougue");
    expect(gains(result, 4)?.entries).toEqual([]);
    expect(gains(result, 2)?.entries).toEqual([]);
  });
});

describe("dnd5e-2014 level page titles — FR-ruleset-character-builder (Pages and breadcrumb)", () => {
  const levelTitles = (result: BuilderEvaluation) =>
    result.pages.filter((page) => page.stepId === "level-up").map((page) => page.title);

  it("nominal: each level page title names its level (page heading and summary cards)", () => {
    expect(levelTitles(evaluate({ ...fighterAnswers, classLevels: 4 }))).toEqual([
      "Montée au niveau 2",
      "Montée au niveau 3",
      "Montée au niveau 4",
    ]);
  });

  it("edge: in levelUp mode the only level page names the new level", () => {
    const result = evaluateBuilder({
      ruleset,
      entries,
      savedAnswers: { ...fighterAnswers, classLevels: 4 },
      answers: {},
      context: { mode: "levelUp", locale: "fr", currentLevel: 4, targetLevel: 5 },
    });

    expect(levelTitles(result)).toEqual(["Montée au niveau 5"]);
  });

  it("failure: no page title keeps a raw {repeat.index} token", () => {
    const result = evaluate({ ...fighterAnswers, classLevels: 3 });

    expect(result.pages.filter((page) => /\{.*\}/.test(page.title))).toEqual([]);
  });
});

describe("dnd5e-2014 expertise — FR-ruleset-character-builder (Expertise, Grant optionsFilter)", () => {
  const rogueAnswers: BuilderAnswers = {
    ...fighterAnswers,
    race: "human",
    raceChoices: {},
    class: "rogue",
    background: "charlatan",
    otherChoices: {},
    equipmentPack: undefined,
    equipmentChoices: {},
  };
  const skillGrant = (result: BuilderEvaluation, grantId: string) =>
    result.pages
      .find((page) => page.key === "skills")
      ?.fields.find((field) => field.id === "skillChoices")
      ?.grants?.find((grant) => grant.id === grantId);
  const expertiseOptions = (result: BuilderEvaluation) =>
    skillGrant(result, "rogue-expertise-1")
      ?.options.map((option) => option.key)
      .sort();

  it("nominal: a level-1 Rogue is offered only its mastered skills", () => {
    const result = evaluate({
      ...rogueAnswers,
      skillChoices: { "rogue-skills": ["acrobatics", "stealth", "perception", "insight"] },
    });

    expect(expertiseOptions(result)).toEqual(
      ["acrobatics", "deception", "insight", "perception", "sleight-of-hand", "stealth"].sort(),
    );
  });

  it("edge: unchecking a class skill drops the expertise taken on it, which keeps proficiency only", () => {
    const result = evaluate({
      ...rogueAnswers,
      skillChoices: {
        "rogue-skills": ["acrobatics", "insight", "perception", "investigation"],
        "rogue-expertise-1": ["stealth", "deception"],
      },
    });

    expect(expertiseOptions(result)).not.toContain("stealth");
    expect(
      result.issues.some(
        (issue) =>
          issue.code === "answer-dropped" && issue.grantId === "rogue-expertise-1" && issue.message === "stealth",
      ),
    ).toBe(true);
    expect(sheet(result).stats.masteries).toMatchObject({ deception: 3 });
    expect((sheet(result).stats.masteries as Record<string, number>).stealth ?? 0).toBeLessThan(2);
  });

  it("edge: in creation a Bard 3 finds its Expertise on the Niveau 3 page, after the Skills page", () => {
    const result = evaluate({
      ...rogueAnswers,
      class: "bard",
      classLevels: 3,
      skillChoices: { "bard-skills": ["arcana", "history", "performance"] },
    });

    expect(levelGrants(result, 3)).toContain("bard-expertise-3");
    expect(skillGrant(result, "bard-expertise-3")).toBeUndefined();
    expect(
      result.pages
        .find((page) => page.key === "level-up:3")
        ?.fields.find((field) => field.id === "levelChoices")
        ?.grants?.find((grant) => grant.id === "bard-expertise-3")
        ?.options.map((option) => option.key)
        .sort(),
    ).toEqual(["arcana", "deception", "history", "performance", "sleight-of-hand"]);
  });

  it("edge: in levelUp mode the Bard 3 Expertise stays on the level page, with the skills already mastered", () => {
    const result = evaluateBuilder({
      ruleset,
      entries,
      savedAnswers: {
        ...rogueAnswers,
        class: "bard",
        classLevels: 2,
        skillChoices: { "bard-skills": ["arcana", "history", "performance"] },
      },
      answers: {},
      context: { mode: "levelUp", locale: "fr", currentLevel: 2, targetLevel: 3 },
    });
    const expertise = result.pages
      .find((page) => page.key === "level-up:3")
      ?.fields.find((field) => field.id === "levelChoices")
      ?.grants?.find((grant) => grant.id === "bard-expertise-3");

    expect(expertise?.options.map((option) => option.key).sort()).toEqual([
      "arcana",
      "deception",
      "history",
      "performance",
      "sleight-of-hand",
    ]);
  });

  it("failure: an expertise on a skill never mastered is never applied, even with its own effect", () => {
    const result = evaluate({
      ...rogueAnswers,
      skillChoices: {
        "rogue-skills": ["acrobatics", "insight", "perception", "investigation"],
        "rogue-expertise-1": ["athletics", "deception"],
      },
    });

    expect(expertiseOptions(result)).not.toContain("athletics");
    expect((sheet(result).stats.masteries as Record<string, number>).athletics ?? 0).toBe(0);
  });
});

describe("dnd5e-2014 ability modifiers — FR-ruleset-character-builder (abilityAllocation, Modifier column)", () => {
  const baseScores = { dexterity: 13, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 };
  const withStrength = (strength: number, raceChoices: BuilderAnswers[string] = {}) =>
    evaluate({
      ...fighterAnswers,
      race: "human",
      raceChoices,
      abilityScores: { method: "roll", scores: { ...baseScores, strength } },
    }).formulas;

  it("nominal: the modifier is computed on the total (base + racial bonus): 14 + 1 (human) = 15 → +2", () => {
    const formulas = withStrength(14, { "human-subrace": ["standard-human"] });

    expect(formulas.strength).toBe(15);
    expect(formulas.strengthModifier).toBe(2);
  });

  it("edge: same computation as the sheet for every total, +0 at 10–11 and −1 at 8–9", () => {
    for (let strength = 3; strength <= 20; strength += 1) {
      const formulas = withStrength(strength);
      const total = formulas.strength as number;
      expect(formulas.strengthModifier).toBe(calculateAbilityBonus(total));
    }
    expect([8, 9, 10, 11].map(calculateAbilityBonus)).toEqual([-1, -1, 0, 0]);
  });

  it("failure guard: the field declares a modifier formula for every ability it allocates", () => {
    const field = evaluate(fighterAnswers)
      .pages.find((page) => page.key === "ability-scores")
      ?.fields.find((candidate) => candidate.type === "abilityAllocation");
    const config = field?.config as { abilities: string[]; modifiers: Record<string, string> };

    expect(Object.keys(config.modifiers).sort()).toEqual([...config.abilities].sort());
    for (const formulaId of Object.values(config.modifiers)) {
      expect(ruleset.formulas?.some((formula) => formula.id === formulaId)).toBe(true);
    }
  });
});
