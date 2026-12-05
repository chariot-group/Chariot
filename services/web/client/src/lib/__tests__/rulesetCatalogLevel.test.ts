import { describe, expect, it } from "vitest";
import { buildCatalog } from "@/lib/rulesetEngine/catalog";
import type { RulesetEntry } from "@/lib/rulesetEngine/types";

const entry = (key: string, level: number | null | undefined): RulesetEntry =>
  ({ type: "class-feature", key, label: { fr: key }, ...(level === undefined ? {} : { level }) }) as RulesetEntry;

/** @see FR-ruleset-character-builder — Web builder UI (entryOverview, levelGains: « Niveau n » rows) */
describe("buildCatalog entry level", () => {
  it("nominal: a numeric level is kept", () => {
    const catalog = buildCatalog([entry("second-wind", 1)], "fr");
    expect(catalog.resolve(catalog.byKey.get("second-wind")!).level).toBe(1);
  });

  it("edge: level 0 is a real level", () => {
    const catalog = buildCatalog([entry("cantrip-feature", 0)], "fr");
    expect(catalog.resolve(catalog.byKey.get("cantrip-feature")!).level).toBe(0);
  });

  it("failure guard: a `null` level sent by the API is dropped (no « Niveau » without number)", () => {
    const catalog = buildCatalog([entry("darkvision", null), entry("keen-senses", undefined)], "fr");
    expect(catalog.resolve(catalog.byKey.get("darkvision")!)).not.toHaveProperty("level");
    expect(catalog.resolve(catalog.byKey.get("keen-senses")!)).not.toHaveProperty("level");
  });
});
