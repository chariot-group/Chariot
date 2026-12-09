import { describe, expect, it } from "vitest";
import { computeLevelUpGains } from "@/lib/characterBuilder/levelUpGains";
import { buildPlayerDraftFromSheet } from "@/lib/characterBuilder/builderDraft";
import { buildLevelUpBuilderRoutes, levelUpBuilderPath } from "@/lib/characterBuilder/builderRoutes";
import type { Player } from "@/types/character";

/** Sheet projected for a level-4 Fighter (before) and with the level-5 draft (after). */
const before = {
  progression: { level: 4 },
  class: [{ name: "Fighter", subclass: "Champion", level: 4, hitDice: 10 }],
  stats: {
    maxHitPoints: 36,
    currentHitPoints: 36,
    proficiencyBonus: 2,
    abilityScores: { strength: 16, dexterity: 14 },
    masteries: { athletics: 1, perception: 0 },
    languages: ["Commun"],
  },
  abilities: [
    { name: "Second souffle", description: "1d10 + niveau" },
    { name: "Fourberie", description: "x", counterMax: 1 },
  ],
  actions: [],
  spellcasting: [],
};
const after = {
  ...before,
  progression: { level: 5 },
  class: [{ name: "Fighter", subclass: "Champion", level: 5, hitDice: 10 }],
  stats: { ...before.stats, maxHitPoints: 44, currentHitPoints: 44, proficiencyBonus: 3 },
  abilities: [
    ...before.abilities.slice(0, 1),
    { name: "Fourberie", description: "x", counterMax: 2 },
    { name: "Attaque supplémentaire", description: "Deux attaques" },
  ],
};

const sheet = (overrides: Partial<Player> = {}): Partial<Player> =>
  ({
    progression: { level: 4, experience: 0 },
    class: [{ name: "Fighter", subclass: "Champion", level: 4, hitDice: 10, hitDiceRemaining: 2 }],
    stats: {
      maxHitPoints: 36,
      currentHitPoints: 20,
      proficiencyBonus: 2,
      abilityScores: { strength: 16, dexterity: 14 },
      masteries: { athletics: 1, perception: 0 },
      languages: ["Commun"],
    },
    abilities: [
      { name: "Second souffle", description: "1d10 + niveau" },
      { name: "Fourberie", description: "x", counterMax: 1 },
    ],
    actions: [],
    spellcasting: [],
    ...overrides,
  }) as unknown as Partial<Player>;

describe("computeLevelUpGains — FR-character-level-up-draft (Applying)", () => {
  it("nominal: adds the level gains to the current sheet", () => {
    const { changes, sheet: next } = computeLevelUpGains(before, after, sheet());

    expect(next.class?.[0]).toMatchObject({ level: 5, hitDiceRemaining: 3 });
    // Hit points: max and current both gain the hit points of the level (+8), current not reset to max.
    expect(next.stats).toMatchObject({ maxHitPoints: 44, currentHitPoints: 28, proficiencyBonus: 3 });
    expect(next.abilities?.map((ability) => ability.name)).toEqual([
      "Second souffle",
      "Fourberie",
      "Attaque supplémentaire",
    ]);
    expect(next.abilities?.[1]).toMatchObject({ counterMax: 2 });
    expect(changes).toContainEqual({ kind: "set", path: "progression.level", from: 4, to: 5 });
    expect(changes).toContainEqual({ kind: "add", list: "abilities", name: "Attaque supplémentaire" });
  });

  it("edge: hand edits are kept — homebrew hit points gain the level, a renamed feature and a hand-set score stay", () => {
    const current = sheet({
      stats: {
        maxHitPoints: 50,
        currentHitPoints: 50,
        proficiencyBonus: 2,
        abilityScores: { strength: 16, dexterity: 15 },
        masteries: { athletics: 1, perception: 0 },
        languages: ["Commun"],
      },
      abilities: [
        { name: "Second souffle", description: "Ma version maison" },
        { name: "Fourberie", description: "x", counterMax: 4 },
      ],
    } as Partial<Player>);
    const afterAsi = {
      ...after,
      stats: { ...after.stats, abilityScores: { strength: 16, dexterity: 16 } },
    };

    const { changes, sheet: next } = computeLevelUpGains(before, afterAsi, current);

    expect(next.stats).toMatchObject({ maxHitPoints: 58, currentHitPoints: 58 });
    expect(next.stats?.abilityScores?.dexterity).toBe(15);
    expect(changes).toContainEqual({
      kind: "kept",
      path: "stats.abilityScores.dexterity",
      current: 15,
      suggested: 16,
    });
    expect(next.abilities?.[0].description).toBe("Ma version maison");
    // The hand-edited counter is kept, not overwritten by the projection.
    expect(next.abilities?.[1]).toMatchObject({ counterMax: 4 });
    expect(changes.some((change) => change.kind === "kept" && change.path === "abilities.Fourberie")).toBe(true);
  });

  it("edge: a gained entry already on the sheet is not added twice", () => {
    const current = sheet({
      abilities: [
        { name: "Second souffle", description: "1d10 + niveau" },
        { name: "Fourberie", description: "x", counterMax: 1 },
        { name: "attaque supplémentaire ", description: "déjà notée" },
      ],
    } as Partial<Player>);

    const { changes, sheet: next } = computeLevelUpGains(before, after, current);

    expect(next.abilities).toHaveLength(3);
    expect(changes).toContainEqual({ kind: "duplicate", list: "abilities", name: "Attaque supplémentaire" });
  });

  it("edge (multiclass): a class taken at this level is appended, the first class keeps its level", () => {
    const multiclass = {
      ...after,
      class: [...before.class, { name: "Rogue", subclass: "", level: 1, hitDice: 8 }],
      stats: { ...after.stats, languages: ["Commun", "Argot des voleurs"] },
    };

    const { changes, sheet: next } = computeLevelUpGains(before, multiclass, sheet());

    expect(next.class).toHaveLength(2);
    expect(next.class?.[0].level).toBe(4);
    expect(next.class?.[1]).toMatchObject({ name: "Rogue", level: 1 });
    expect(next.stats?.languages).toEqual(["Commun", "Argot des voleurs"]);
    expect(changes).toContainEqual({ kind: "add", list: "class", name: "Rogue" });
  });

  it("edge (spells): new slots and spells are added, used slots are kept", () => {
    const caster = (slots: number, spells: string[]) => [
      {
        className: "Wizard",
        ability: "intelligence",
        saveDC: 13,
        attackBonus: 5,
        totalSlots: slots,
        spellSlotsByLevel: { "1": { total: slots, used: 0 } },
        spells: spells.map((name) => ({ name, level: 1, source: "codex" })),
      },
    ];
    const current = sheet({
      spellcasting: [
        { ...caster(2, ["Projectile magique"])[0], spellSlotsByLevel: { "1": { total: 2, used: 1 } } },
      ],
    } as unknown as Partial<Player>);

    const { sheet: next } = computeLevelUpGains(
      { ...before, spellcasting: caster(2, ["Projectile magique"]) },
      { ...after, spellcasting: caster(3, ["Projectile magique", "Bouclier"]) },
      current,
    );

    const block = next.spellcasting?.[0];
    expect(block?.spellSlotsByLevel["1"]).toEqual({ total: 3, used: 1 });
    expect(block?.spells.map((spell) => spell.name)).toEqual(["Projectile magique", "Bouclier"]);
    // Builder-only markers are not written to the sheet.
    expect(block?.spells[1]).not.toHaveProperty("source");
  });

  it("failure guard: nothing outside the gains changes (treasure, identity)", () => {
    const { sheet: next } = computeLevelUpGains(before, after, sheet({ firstname: "Brannok" } as Partial<Player>));

    expect(Object.keys(next).sort()).toEqual(["abilities", "actions", "affinities", "class", "spellcasting", "stats"]);
  });
});

describe("builder answers and routes — FR-character-level-up-draft (Stored builder choices, Builder in level-up mode)", () => {
  it("nominal: the creation draft carries the answers with the projected level", () => {
    const draft = buildPlayerDraftFromSheet({ progression: { level: 3 } }, null, "r1", { class: "fighter" });

    expect(draft).toMatchObject({ rulesetId: "r1", builderAnswers: { class: "fighter" }, builderLevel: 3 });
  });

  it("edge: no answers are kept without a projected level", () => {
    const draft = buildPlayerDraftFromSheet({}, null, "r1", { class: "fighter" });

    expect(draft).not.toHaveProperty("builderAnswers");
    expect(draft).not.toHaveProperty("builderLevel");
  });

  it("nominal: level-up routes go back to the sheet, in Player space and in a campaign group", () => {
    expect(buildLevelUpBuilderRoutes("p1")).toMatchObject({
      scope: "level-up:p1",
      cancelPath: "/characters/p1",
      levelUp: { characterId: "p1" },
    });
    expect(buildLevelUpBuilderRoutes("p1", { campaignId: "c1", groupId: "g1" }).cancelPath).toBe(
      "/campaigns/c1/groups/g1/characters/p1",
    );
    expect(levelUpBuilderPath("/fr/characters/p1/")).toBe("/fr/characters/p1/level-up");
  });
});
