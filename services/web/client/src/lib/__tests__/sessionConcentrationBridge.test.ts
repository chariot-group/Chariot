import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  registerConcentrationUpdateApplier,
  submitPlayerConcentrationStates,
  submitTrackerConcentrationUpdate,
} from "@/lib/sessionConcentrationBridge";
import { getPooledSessionSocket } from "@/lib/sessionSocketPool";

vi.mock("@/lib/sessionSocketPool", () => ({
  getPooledSessionSocket: vi.fn(),
}));

describe("FR-tracker-concentration — sessionConcentrationBridge", () => {
  beforeEach(() => {
    registerConcentrationUpdateApplier(null);
    vi.mocked(getPooledSessionSocket).mockReset();
  });

  it("nominal: relays player updates via WebSocket when applier does not handle them", () => {
    const emit = vi.fn();
    vi.mocked(getPooledSessionSocket).mockReturnValue({ connected: true, emit } as never);

    registerConcentrationUpdateApplier(() => false);

    submitTrackerConcentrationUpdate("ABC123", {
      characterId: "char-869",
      concentration: { spellName: "Bless" },
      pendingConcentrationCheck: null,
    });

    expect(emit).toHaveBeenCalledWith("session:player-concentration-updated", {
      sessionId: "ABC123",
      characterId: "char-869",
      concentration: { spellName: "Bless" },
      pendingConcentrationCheck: null,
    });
  });

  it("nominal: GM applier short-circuits socket relay when handled locally", () => {
    const emit = vi.fn();
    vi.mocked(getPooledSessionSocket).mockReturnValue({ connected: true, emit } as never);

    registerConcentrationUpdateApplier(() => true);

    submitTrackerConcentrationUpdate("ABC123", {
      characterId: "char-gm",
      concentration: { spellName: "Haste" },
      pendingConcentrationCheck: null,
    });

    expect(emit).not.toHaveBeenCalled();
  });

  it("failure: ignores empty characterId", () => {
    const emit = vi.fn();
    vi.mocked(getPooledSessionSocket).mockReturnValue({ connected: true, emit } as never);

    submitTrackerConcentrationUpdate("ABC123", {
      characterId: "  ",
      concentration: { spellName: "Bless" },
    });

    expect(emit).not.toHaveBeenCalled();
  });

  it("failure: skips emit when socket is disconnected", () => {
    const emit = vi.fn();
    vi.mocked(getPooledSessionSocket).mockReturnValue({ connected: false, emit } as never);

    submitTrackerConcentrationUpdate("ABC123", {
      characterId: "char-869",
      concentration: { spellName: "Bless" },
    });

    expect(emit).not.toHaveBeenCalled();
  });

  describe("states given by a player's spell", () => {
    const payload = {
      characterId: "char-869",
      concentrationId: "c1",
      targetRowIds: ["g1:david"],
      state: { kind: "customEffect" as const, name: "Bless" },
    };
    const mockSocket = (connected: boolean, emitWithAck = vi.fn()) => {
      vi.mocked(getPooledSessionSocket).mockReturnValue({ connected, timeout: () => ({ emitWithAck }) } as never);
      return emitWithAck;
    };

    it("nominal: succeeds once the gateway acknowledges the relay", async () => {
      const emitWithAck = mockSocket(true, vi.fn().mockResolvedValue({ ok: true }));
      await expect(submitPlayerConcentrationStates("ABC123", payload)).resolves.toBe(true);
      expect(emitWithAck).toHaveBeenCalledWith("session:player-concentration-states", {
        sessionId: "ABC123",
        ...payload,
      });
    });

    it("failure: reports a gateway that rejects or does not know the event", async () => {
      mockSocket(true, vi.fn().mockRejectedValue(new Error("operation has timed out")));
      await expect(submitPlayerConcentrationStates("ABC123", payload)).resolves.toBe(false);
    });

    it("failure: reports a lost connection without sending", async () => {
      const emitWithAck = mockSocket(false);
      await expect(submitPlayerConcentrationStates("ABC123", payload)).resolves.toBe(false);
      expect(emitWithAck).not.toHaveBeenCalled();
    });
  });
});
