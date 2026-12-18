/** @see FR-group-npc-encounter-builder */

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EncounterBudget } from "@/lib/encounterBuilder";
import type { CodexMonsterItem } from "@/services/CodexService";

const searchMonsters = vi.fn();
const getMonsterById = vi.fn();

vi.mock("@/services/CodexService", () => ({
  default: {
    searchMonsters: (...args: unknown[]) => searchMonsters(...args),
    getMonsterById: (...args: unknown[]) => getMonsterById(...args),
    overlayMonsterTranslationsFromDetail: (item: unknown) => item,
    populateMonstersList: async (items: unknown[]) => items,
    convertToChariotNPC: (item: { _id: string }) => ({ firstname: item._id }),
  },
}));

const monster = (id: string): CodexMonsterItem => ({
  _id: id,
  tag: 0,
  languages: ["fr"],
  translations: {},
  deletedAt: null,
  createdAt: "",
  updatedAt: "",
});
const page = (ids: string[]) => ({ data: ids.map(monster) });

const budget: EncounterBudget = {
  totalXp: 900,
  tiers: [
    { tier: "minion", count: 3, perMonsterXp: 120, range: { minCr: 0.25, maxCr: 0.5 } },
    { tier: "boss", count: 1, perMonsterXp: 540, range: { minCr: 1, maxCr: 2 } },
  ],
};

describe("FR-group-npc-encounter-builder — loadTierOptions", () => {
  beforeEach(() => {
    searchMonsters.mockReset();
  });

  it("nominal: searches each tier in its CR range", async () => {
    searchMonsters.mockResolvedValueOnce(page(["goblin"])).mockResolvedValueOnce(page(["ogre"]));
    const { loadTierOptions } = await import("@/lib/encounterProposals");

    const options = await loadTierOptions(budget, { lang: "fr", gameSystem: "DND_5E" });

    expect(searchMonsters).toHaveBeenNthCalledWith(1, "", "fr", 1, 50, "DND_5E", { minCr: 0.25, maxCr: 0.5 });
    expect(options.map(({ tier, monsters }) => [tier, monsters.map((m) => m._id)])).toEqual([
      ["minion", ["goblin"]],
      ["boss", ["ogre"]],
    ]);
  });

  it("edge: widens an empty range once, then leaves the tier empty", async () => {
    searchMonsters
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page(["bandit"]));
    const { loadTierOptions } = await import("@/lib/encounterProposals");

    const options = await loadTierOptions(budget, { lang: "fr" });

    expect(searchMonsters).toHaveBeenNthCalledWith(2, "", "fr", 1, 50, undefined, { minCr: 0.125, maxCr: 0.5 });
    expect(options[0]).toEqual({ tier: "minion", range: { minCr: 0.125, maxCr: 0.5 }, monsters: [] });
    expect(options[1].range).toEqual({ minCr: 0.5, maxCr: 2 });
    expect(options[1].monsters.map((m) => m._id)).toEqual(["bandit"]);
  });

  it("failure: propagates a Codex error", async () => {
    searchMonsters.mockRejectedValue(new Error("codex down"));
    const { loadTierOptions } = await import("@/lib/encounterProposals");

    await expect(loadTierOptions(budget, { lang: "fr" })).rejects.toThrow("codex down");
  });
});

describe("FR-group-npc-encounter-builder — buildEncounterSelections", () => {
  beforeEach(() => {
    getMonsterById.mockReset().mockResolvedValue(null);
  });

  it("nominal: builds one NPC per slot and fetches each monster once", async () => {
    const { buildEncounterSelections } = await import("@/lib/encounterProposals");

    const selections = await buildEncounterSelections([monster("goblin"), monster("goblin"), monster("ogre")], "fr");

    expect(selections).toEqual([
      { kind: "npc", draft: { firstname: "goblin" } },
      { kind: "npc", draft: { firstname: "goblin" } },
      { kind: "npc", draft: { firstname: "ogre" } },
    ]);
    expect(getMonsterById).toHaveBeenCalledTimes(2);
  });
});
