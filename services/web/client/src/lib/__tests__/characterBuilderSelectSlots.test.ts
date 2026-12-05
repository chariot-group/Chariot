import { describe, expect, it } from "vitest";
import {
  checkSlotOption,
  clearSlotOptions,
  slotKeys,
  slotOptions,
  uncheckSlotOption,
} from "@/lib/characterBuilder/selectSlots";
import type { EvaluatedSelectSlot, ResolvedEntry } from "@/lib/rulesetEngine/types";

/**
 * Classes card (`selectSlots`): the first class checked is the starting class, unchecking shifts the next slot up.
 * @see FR-ruleset-character-builder — Multiclass in creation
 */

const SLOTS: EvaluatedSelectSlot[] = [
  { select: "class", fields: ["classLevels"] },
  { select: "secondClass", fields: ["secondClassLevels"] },
];

const entry = (key: string, hint?: string): ResolvedEntry =>
  ({ key, type: "class", label: key, data: {}, ...(hint ? { hint } : {}) }) as ResolvedEntry;

describe("selectSlots — FR-ruleset-character-builder (Multiclass in creation)", () => {
  it("nominal: the first class checked is the starting class, the next one the second class", () => {
    const first = checkSlotOption({}, SLOTS, "fighter");
    const both = checkSlotOption({ ...first, classLevels: 3 }, SLOTS, "rogue");

    expect(both).toEqual({ class: "fighter", classLevels: 3, secondClass: "rogue" });
    expect(slotKeys(both, SLOTS)).toEqual(["fighter", "rogue"]);
  });

  it("edge: unchecking the starting class makes the second class, with its levels, the starting class", () => {
    const answers = { class: "fighter", classLevels: 3, secondClass: "rogue", secondClassLevels: 2, race: "elf" };

    expect(uncheckSlotOption(answers, SLOTS, "fighter")).toEqual({ class: "rogue", classLevels: 2, race: "elf" });
    expect(uncheckSlotOption(answers, SLOTS, "rogue")).toEqual({ class: "fighter", classLevels: 3, race: "elf" });
  });

  it("edge: on a repeated page the answers of the page index only move", () => {
    const answers = { class: { "2": "fighter", "3": "wizard" }, secondClass: { "2": "rogue" } };

    expect(uncheckSlotOption(answers, SLOTS, "fighter", 2)).toEqual({ class: { "2": "rogue", "3": "wizard" } });
  });

  it("failure guard: a third class, an already checked class or an unknown key changes nothing", () => {
    const full = { class: "fighter", secondClass: "rogue" };

    expect(checkSlotOption(full, SLOTS, "wizard")).toBe(full);
    expect(checkSlotOption(full, SLOTS, "fighter")).toBe(full);
    expect(uncheckSlotOption(full, SLOTS, "wizard")).toBe(full);
  });

  it("options: the list keeps the first slot options and their hint, even when a later slot excludes the option", () => {
    // The checked starting class is filtered out of the second slot: its recommended abilities stay on its card.
    const options = slotOptions([
      [
        entry("fighter", "Caractéristiques conseillées : Force ou Dextérité"),
        entry("rogue", "Caractéristique conseillée : Dextérité"),
      ],
      [entry("rogue")],
    ]);

    expect(options.map((option) => [option.key, option.hint])).toEqual([
      ["fighter", "Caractéristiques conseillées : Force ou Dextérité"],
      ["rogue", "Caractéristique conseillée : Dextérité"],
    ]);
  });

  it("edge: an option without hint in the first slot takes the hint of a later slot", () => {
    const options = slotOptions([[entry("fighter"), entry("rogue")], [entry("rogue", "Indication")]]);

    expect(options.map((option) => [option.key, option.hint])).toEqual([
      ["fighter", undefined],
      ["rogue", "Indication"],
    ]);
  });
});

describe("clearSlotOptions — FR-ruleset-character-builder (Reset a choice)", () => {
  it("nominal: both classes and their levels are emptied, other answers kept", () => {
    const answers = { class: "fighter", classLevels: 3, secondClass: "rogue", secondClassLevels: 2, race: "elf" };

    expect(clearSlotOptions(answers, SLOTS)).toEqual({ race: "elf" });
  });

  it("edge: on a repeated page only the page index is emptied", () => {
    const answers = { class: { "2": "fighter", "3": "wizard" }, secondClass: { "2": "rogue" } };

    expect(clearSlotOptions(answers, SLOTS, 2)).toEqual({ class: { "3": "wizard" } });
  });

  it("failure guard: with no class checked the answers are unchanged", () => {
    const answers = { race: "elf" };

    expect(clearSlotOptions(answers, SLOTS)).toBe(answers);
  });
});
