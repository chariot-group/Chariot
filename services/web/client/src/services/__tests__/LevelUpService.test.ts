import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Player } from "@/types/character";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() }));
const emitCharacterSheetUpdated = vi.hoisted(() => vi.fn());
const snapshot = vi.hoisted(() => vi.fn());

vi.mock("@/services/ApiService", () => ({ default: () => api }));
vi.mock("@/services/RulesetService", () => ({ default: { resolveRuleset: vi.fn() } }));
vi.mock("@/lib/sessionCharacterSyncBridge", () => ({ emitCharacterSheetUpdated }));
vi.mock("@/lib/sessionSnapshot", () => ({ getSessionSnapshotForBroadcast: snapshot }));

import levelUpService from "@/services/LevelUpService";

const sheet = {
  _id: "c1",
  groups: [{ _id: "g1" }],
  progression: { level: 4, experience: 0 },
  class: [{ name: "Fighter", level: 5, hitDice: 10 }],
  stats: { maxHitPoints: 42 },
} as unknown as Partial<Player>;

describe("LevelUpService — FR-character-level-up-draft", () => {
  beforeEach(() => {
    for (const mock of Object.values(api)) mock.mockReset();
    emitCharacterSheetUpdated.mockReset();
    snapshot.mockReset();
  });

  it("nominal: apply sends the gains without groups nor level (set by the API) and returns the sheet", async () => {
    api.post.mockResolvedValue({ data: { message: "ok", data: { _id: "c1", progression: { level: 5 } } } });

    const updated = await levelUpService.apply("c1", { baseLevel: 4, builderAnswers: { class: "fighter" }, sheet });

    expect(api.post).toHaveBeenCalledWith("/characters/players/c1/level-up", {
      baseLevel: 4,
      builderAnswers: { class: "fighter" },
      sheet: { _id: "c1", class: sheet.class, stats: sheet.stats },
    });
    expect(updated.progression?.level).toBe(5);
    // Outside a session nothing is broadcast.
    expect(emitCharacterSheetUpdated).not.toHaveBeenCalled();
  });

  it("edge (session): the applied sheet is synchronized like any sheet save (FR-session-combat-sync)", async () => {
    api.post.mockResolvedValue({ data: { message: "ok", data: { _id: "c1" } } });
    snapshot.mockReturnValue({ code: "ABCD" });

    await levelUpService.apply("c1", { baseLevel: 4, builderAnswers: {}, sheet });

    expect(emitCharacterSheetUpdated).toHaveBeenCalledWith("ABCD", "c1");
  });

  it("nominal: saveDraft sends the rebuilt base answers only when there are some", async () => {
    api.put.mockResolvedValue({ data: { message: "ok", data: {} } });

    await levelUpService.saveDraft("c1", 3, { hitPoints: { 4: 7 } });
    await levelUpService.saveDraft("c1", 3, { hitPoints: { 4: 7 } }, { race: "dwarf" });

    expect(api.put).toHaveBeenNthCalledWith(1, "/characters/players/c1/level-up/draft", {
      baseLevel: 3,
      answers: { hitPoints: { 4: 7 } },
    });
    expect(api.put).toHaveBeenNthCalledWith(2, "/characters/players/c1/level-up/draft", {
      baseLevel: 3,
      answers: { hitPoints: { 4: 7 } },
      baseAnswers: { race: "dwarf" },
    });
  });

  it("failure: a refused apply (stale draft, 409) is thrown and nothing is broadcast", async () => {
    api.post.mockRejectedValue(Object.assign(new Error("conflict"), { response: { status: 409 } }));
    snapshot.mockReturnValue({ code: "ABCD" });

    await expect(levelUpService.apply("c1", { baseLevel: 4, builderAnswers: {}, sheet })).rejects.toThrow("conflict");
    expect(emitCharacterSheetUpdated).not.toHaveBeenCalled();
  });
});
