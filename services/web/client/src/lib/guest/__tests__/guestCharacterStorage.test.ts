import { describe, expect, it } from "vitest";
import {
  GUEST_BUILDER_TOKEN_KEY,
  loadGuestBuilderToken,
  loadPendingGuestEdit,
  loadPendingGuestSave,
  saveGuestBuilderToken,
  savePendingGuestEdit,
  savePendingGuestSave,
  takeGuestReturnAction,
} from "@/lib/guest/guestCharacterStorage";

const TOKEN = "-seeHTilfzQfi3_15Vt2DJStYQZSt0bMpuouEH0RrpI";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
}

describe("guestCharacterStorage — FR-character-builder-guest", () => {
  it("nominal: keeps the guest sheet of the builder progress and the pending save apart", () => {
    const storage = memoryStorage();
    saveGuestBuilderToken(storage, TOKEN);
    expect(loadGuestBuilderToken(storage)).toBe(TOKEN);
    expect(loadPendingGuestSave(storage)).toBeNull();

    savePendingGuestSave(storage, TOKEN);
    saveGuestBuilderToken(storage, null);
    expect(loadGuestBuilderToken(storage)).toBeNull();
    expect(loadPendingGuestSave(storage)).toBe(TOKEN);
  });

  it("edge: a malformed stored value is ignored, a malformed token is never written", () => {
    const storage = memoryStorage();
    storage.setItem(GUEST_BUILDER_TOKEN_KEY, "../../etc");
    expect(loadGuestBuilderToken(storage)).toBeNull();

    saveGuestBuilderToken(storage, "short");
    expect(storage.data.has(GUEST_BUILDER_TOKEN_KEY)).toBe(false);
  });

  it("failure: an unavailable storage neither throws nor returns a token", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(() => saveGuestBuilderToken(broken, TOKEN)).not.toThrow();
    expect(loadGuestBuilderToken(broken)).toBeNull();
    expect(loadPendingGuestSave(undefined)).toBeNull();
  });

  it("nominal: the edit asked before signing in is kept apart from the save, and cleared once handled", () => {
    const storage = memoryStorage();
    savePendingGuestEdit(storage, TOKEN);
    expect(loadPendingGuestEdit(storage)).toBe(TOKEN);
    expect(loadPendingGuestSave(storage)).toBeNull();
    savePendingGuestEdit(storage, null);
    expect(loadPendingGuestEdit(storage)).toBeNull();
  });

  it("nominal: back from the sign-in, the edit asked on the guest page opens the builder once", () => {
    const storage = memoryStorage();
    savePendingGuestEdit(storage, TOKEN);
    expect(takeGuestReturnAction(storage, TOKEN)).toBe("edit");
    expect(takeGuestReturnAction(storage, TOKEN)).toBeNull();
  });

  it("edge: a save asked before is kept for the form; another guest sheet triggers nothing", () => {
    const storage = memoryStorage();
    savePendingGuestSave(storage, TOKEN);
    expect(takeGuestReturnAction(storage, TOKEN)).toBe("save");
    expect(loadPendingGuestSave(storage)).toBe(TOKEN);
    savePendingGuestEdit(storage, TOKEN);
    expect(takeGuestReturnAction(storage, "A".repeat(43))).toBeNull();
    expect(loadPendingGuestEdit(storage)).toBe(TOKEN);
  });
});
