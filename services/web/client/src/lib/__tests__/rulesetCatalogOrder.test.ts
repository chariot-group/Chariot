import { describe, expect, it } from "vitest";
import { buildCatalog, sortByDataOrder } from "@/lib/rulesetEngine/catalog";
import type { RulesetEntry } from "@/lib/rulesetEngine/types";

const entry = (key: string, order?: unknown): RulesetEntry =>
  ({ type: "alignment", key, label: { fr: key }, data: order === undefined ? {} : { order } }) as RulesetEntry;

/** @see FR-ruleset-character-builder — Web builder UI (Option order and fixed columns) */
describe("catalog option order (data.order)", () => {
  it("nominal: a family follows its data.order, not the API key order", () => {
    const apiOrder = ["chaotic-evil", "chaotic-good", "lawful-good", "neutral-good"].map((key) =>
      entry(key, { "lawful-good": 1, "neutral-good": 2, "chaotic-good": 3, "chaotic-evil": 9 }[key]),
    );
    const catalog = buildCatalog(apiOrder, "fr");
    expect(catalog.byType.get("alignment")?.map((item) => item.key)).toEqual([
      "lawful-good",
      "neutral-good",
      "chaotic-good",
      "chaotic-evil",
    ]);
  });

  it("edge: entries without order keep their given order, after the ordered ones", () => {
    expect(sortByDataOrder([entry("b"), entry("a"), entry("c", 1)]).map((item) => item.key)).toEqual(["c", "b", "a"]);
  });

  it("failure guard: a non-numeric order is ignored (catalog order kept)", () => {
    expect(sortByDataOrder([entry("b", "1"), entry("a", null)]).map((item) => item.key)).toEqual(["b", "a"]);
  });
});
