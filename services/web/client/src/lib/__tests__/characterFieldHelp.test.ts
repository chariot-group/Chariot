import { describe, expect, it } from "vitest";
import fr from "@/../messages/fr.json";
import en from "@/../messages/en.json";
import es from "@/../messages/es.json";
import {
  sheetHelpId,
  abilityHelpId,
  skillHelpId,
  CHARACTER_FIELD_HELP,
  CHARACTER_FIELD_HELP_IDS,
  characterFieldHelpRules,
  fieldBounds,
  type CharacterFieldHelpId,
} from "@/lib/characterFieldHelp";

/** @see FR-character-field-help */

const LOCALES = { fr, en, es } as const;

type HelpMessages = Record<string, unknown> & {
  fields: Record<string, string>;
  rules: Record<string, string>;
  notes: Record<string, string>;
};

const helpOf = (messages: (typeof LOCALES)[keyof typeof LOCALES]) =>
  (messages.characterDetail as unknown as { fieldHelp: HelpMessages }).fieldHelp;

const keysOf = (value: unknown, prefix = ""): string[] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

describe("characterFieldHelpRules", () => {
  it("nominal: a bounded number lists optional, its range and its notes", () => {
    expect(characterFieldHelpRules("level")).toEqual([
      { key: "rules.optional" },
      { key: "rules.range", values: { min: 1, max: 20 } },
      { key: "notes.levelSyncsExperience" },
    ]);
  });

  it("nominal: a required field says so first", () => {
    expect(characterFieldHelpRules("actionName")[0]).toEqual({ key: "rules.required" });
  });

  it("edge: a text field without enforced limit announces no character limit", () => {
    expect(characterFieldHelpRules("firstname")).toEqual([{ key: "rules.optional" }, { key: "rules.noLengthLimit" }]);
  });

  it("edge: a group lists only its bounds and notes, never required / optional", () => {
    const rules = characterFieldHelpRules("abilityScores");

    expect(rules).toContainEqual({ key: "rules.range", values: { min: 1, max: 30 } });
    expect(rules.map((rule) => rule.key)).not.toContain("rules.optional");
    expect(rules.map((rule) => rule.key)).not.toContain("rules.required");
  });

  it("edge: an unbounded number gets the plain number line, a min-only number its minimum", () => {
    expect(characterFieldHelpRules("initiative")).toContainEqual({ key: "rules.number" });
    expect(characterFieldHelpRules("armorClass")).toContainEqual({ key: "rules.min", values: { min: 0 } });
  });

  it("fieldBounds returns the catalog bounds given to the inputs", () => {
    expect(fieldBounds("passivePerception")).toEqual({ min: 1, max: 40 });
    expect(fieldBounds("spellLevel")).toEqual({ min: 0, max: 9 });
    expect(fieldBounds("firstname")).toEqual({ min: undefined, max: undefined });
  });
});

describe("per-skill and per-ability help", () => {
  it("nominal: every sheet skill and ability key maps to its own help entry", () => {
    const skills = [
      "acrobatics",
      "arcana",
      "athletics",
      "stealth",
      "animalHandling",
      "sleightHand",
      "history",
      "intimidation",
      "insight",
      "investigation",
      "medicine",
      "nature",
      "perception",
      "persuasion",
      "religion",
      "performance",
      "survival",
      "deception",
    ];
    const abilities = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];

    expect(skills.map(skillHelpId)).not.toContain(undefined);
    expect(abilities.map(abilityHelpId)).not.toContain(undefined);
    expect(skillHelpId("sleightHand")).toBe("skillSleightHand");
    expect(abilityHelpId("wisdom")).toBe("abilityWisdom");
  });

  it("edge: an ability help shows the score range and how the modifier is computed", () => {
    expect(characterFieldHelpRules("abilityStrength")).toEqual([
      { key: "rules.optional" },
      { key: "rules.range", values: { min: 1, max: 30 } },
      { key: "notes.abilityModifier" },
    ]);
  });

  it("failure guard: an unknown key has no help (no broken button)", () => {
    expect(skillHelpId("cooking")).toBeUndefined();
    expect(abilityHelpId("luck")).toBeUndefined();
  });

  it("nominal: every skill text names its associated ability in every locale", () => {
    const names = {
      fr: ["Force", "Dextérité", "Intelligence", "Sagesse", "Charisme"],
      en: ["Strength", "Dexterity", "Intelligence", "Wisdom", "Charisma"],
      es: ["Fuerza", "Destreza", "Inteligencia", "Sabiduría", "Carisma"],
    } as const;
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const help = helpOf(messages);
      for (const id of CHARACTER_FIELD_HELP_IDS.filter((key) => key.startsWith("skill") && key !== "skills")) {
        const text = help.fields[id];
        expect(
          names[locale as keyof typeof names].some((name) => text.includes(`(${name})`)),
          `${locale}: ${id}`,
        ).toBe(true);
      }
    }
  });
});

describe("field help messages", () => {
  it("nominal: every catalog field has a business text in every locale", () => {
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const help = helpOf(messages);
      for (const id of CHARACTER_FIELD_HELP_IDS) {
        expect(help.fields[id], `${locale}: fields.${id}`).toEqual(expect.any(String));
        expect(help.fields[id].trim().length, `${locale}: fields.${id}`).toBeGreaterThan(0);
      }
    }
  });

  it("nominal: every rule line of every field resolves in every locale", () => {
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const help = helpOf(messages);
      for (const id of Object.keys(CHARACTER_FIELD_HELP) as CharacterFieldHelpId[]) {
        for (const { key } of characterFieldHelpRules(id)) {
          const [section, name] = key.split(".") as ["rules" | "notes", string];
          expect(help[section][name], `${locale}: ${key} (${id})`).toEqual(expect.any(String));
        }
      }
    }
  });

  it("failure guard: the three locales declare exactly the same help keys", () => {
    const frKeys = keysOf(helpOf(fr)).sort();

    expect(keysOf(helpOf(en)).sort()).toEqual(frKeys);
    expect(keysOf(helpOf(es)).sort()).toEqual(frKeys);
  });

  it("failure guard: no orphan text without a catalog entry", () => {
    expect(Object.keys(helpOf(fr).fields).sort()).toEqual([...CHARACTER_FIELD_HELP_IDS].sort());
  });
});

describe("sheetHelpId (builder fields, FR-character-field-help)", () => {
  it("nominal: a ruleset sheetHelp naming a sheet help resolves to it", () => {
    expect(sheetHelpId("alignment")).toBe("alignment");
  });

  it("edge / failure guard: a missing or unknown id resolves to nothing", () => {
    expect(sheetHelpId(undefined)).toBeUndefined();
    expect(sheetHelpId("notASheetField")).toBeUndefined();
  });
});
