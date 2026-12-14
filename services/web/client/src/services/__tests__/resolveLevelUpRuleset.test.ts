import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveRuleset = vi.fn();
vi.mock("@/services/RulesetService", () => ({ default: { resolveRuleset: (...args: unknown[]) => resolveRuleset(...args) } }));
vi.mock("@/services/ApiService", () => ({ default: vi.fn() }));
vi.mock("@/lib/sessionCharacterSyncBridge", () => ({ emitCharacterSheetUpdated: vi.fn() }));
vi.mock("@/lib/sessionSnapshot", () => ({ getSessionSnapshotForBroadcast: vi.fn() }));

import { resolveLevelUpRuleset } from "@/services/LevelUpService";

const published = { _id: "v36", key: "dnd5e-2014" };

describe("resolveLevelUpRuleset — FR-character-level-up-draft / FR-game-system", () => {
  beforeEach(() => resolveRuleset.mockReset());

  it("nominal: resolves the ruleset the character was built with", async () => {
    resolveRuleset.mockResolvedValueOnce(published);
    await expect(resolveLevelUpRuleset({ rulesetId: "v35", gameSystem: "DND_5E" })).resolves.toBe(published);
    expect(resolveRuleset).toHaveBeenCalledWith({ rulesetId: "v35" });
  });

  it("edge: a legacy sheet without ruleset nor game system uses the default game system", async () => {
    resolveRuleset.mockResolvedValueOnce(published);
    await expect(resolveLevelUpRuleset({ rulesetId: null, gameSystem: null })).resolves.toBe(published);
    expect(resolveRuleset).toHaveBeenCalledWith({ gameSystem: "DND_5E" });
  });

  it("failure: no published ruleset for the game system gives null", async () => {
    resolveRuleset.mockResolvedValue(null);
    await expect(resolveLevelUpRuleset({ rulesetId: "gone", gameSystem: "DND_5E" })).resolves.toBeNull();
    expect(resolveRuleset).toHaveBeenLastCalledWith({ gameSystem: "DND_5E" });
  });
});
