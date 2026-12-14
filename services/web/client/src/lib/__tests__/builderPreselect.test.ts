import { describe, expect, it } from "vitest";
import { preselectAnswers, readPreselect, withoutPreselect } from "@/lib/characterBuilder/preselect";
import type { BuilderStep, RulesetEntry } from "@/lib/rulesetEngine/types";

/** FR-ruleset-character-builder — Pre-selection by URL */
const step = (id: string, fields: BuilderStep["fields"], extra: Partial<BuilderStep> = {}): BuilderStep => ({
  id,
  order: 0,
  title: { en: id },
  breadcrumb: { en: id },
  modes: ["creation"],
  fields,
  ...extra,
});
const select = (id: string, type: string) => ({ id, type: "entitySelect" as const, label: { en: id }, source: { type } });
const ruleset = {
  flow: {
    steps: [
      step("origin", [select("race", "race"), select("background", "background")]),
      step("class", [select("class", "class")]),
      step("extra-class", [select("secondClass", "class")], { repeat: { from: 1, to: 2 } }),
      step("level-up", [select("levelUpClass", "class")], { modes: ["levelUp"] }),
    ],
  },
};
const entry = (type: string, key: string): RulesetEntry => ({ type, key, label: { en: key } });
const entries = [entry("race", "elf"), entry("class", "paladin"), entry("background", "sage"), entry("subclass", "champion")];

describe("builder pre-selection by URL", () => {
  it("nominal: each valid parameter fills its creation field", () => {
    expect(preselectAnswers(ruleset, entries, { race: "elf", class: "paladin", background: "sage" })).toEqual({
      race: "elf",
      class: "paladin",
      background: "sage",
    });
  });

  it("edge: unknown key, key of another type and unsupported parameters are ignored", () => {
    expect(preselectAnswers(ruleset, entries, { race: "paladin", class: "wizard" })).toEqual({});
    expect(readPreselect("?subclass=champion&x=1")).toBeNull();
  });

  it("edge: repeated and level-up fields are never filled", () => {
    expect(Object.keys(preselectAnswers(ruleset, entries, { class: "paladin" }))).toEqual(["class"]);
  });

  it("reads trimmed parameters and removes only them from the address", () => {
    expect(readPreselect("?class=%20paladin%20&race=&auth=register")).toEqual({ class: "paladin" });
    expect(withoutPreselect("https://chariot.tools/fr/characters/new/builder?class=paladin&race=elf&ref=a#top")).toBe(
      "/fr/characters/new/builder?ref=a#top",
    );
  });

  it("failure: a ruleset without a matching field gives no answer", () => {
    expect(preselectAnswers({ flow: { steps: [] } }, entries, { class: "paladin" })).toEqual({});
  });
});
