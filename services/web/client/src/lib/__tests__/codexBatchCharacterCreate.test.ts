/** @see FR-group-npc-encounter-builder */

import { beforeEach, describe, expect, it, vi } from "vitest";

const createCharacter = vi.fn();

vi.mock("@/services/CharacterService", () => ({
  default: { createCharacter: (...args: unknown[]) => createCharacter(...args) },
}));
vi.mock("@/lib/prepareCodexCharacterCreateData", () => ({
  prepareCodexCharacterCreateData: (selection: { draft: unknown }, context: { groupId: string }) => ({
    draft: selection.draft,
    groups: [context.groupId],
  }),
}));
vi.mock("@/schemas/character", () => ({
  createNpcSchema: () => ({ parseAsync: async (value: unknown) => value }),
  createPlayerSchema: () => ({ parseAsync: async (value: unknown) => value }),
}));

const tZod = (key: string) => key;
const npc = (name: string) => ({ kind: "npc" as const, draft: { firstname: name } });

describe("FR-group-npc-encounter-builder — createCharactersFromCodexSelectionsSettled", () => {
  beforeEach(() => {
    createCharacter.mockReset();
  });

  it("nominal: creates every NPC in the new group", async () => {
    createCharacter.mockImplementation(async (_type, data) => ({ _id: data.draft.firstname }));
    const { createCharactersFromCodexSelectionsSettled } = await import("@/lib/codexBatchCharacterCreate");

    const result = await createCharactersFromCodexSelectionsSettled([npc("a"), npc("b")], { groupId: "g1" }, tZod);

    expect(createCharacter).toHaveBeenCalledWith("npcs", { draft: { firstname: "a" }, groups: ["g1"] });
    expect(result).toEqual({ created: [{ _id: "a" }, { _id: "b" }], failedCount: 0 });
  });

  it("failure: keeps going after a failed NPC and counts it", async () => {
    createCharacter.mockRejectedValueOnce(new Error("500")).mockResolvedValueOnce({ _id: "b" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { createCharactersFromCodexSelectionsSettled } = await import("@/lib/codexBatchCharacterCreate");

    const result = await createCharactersFromCodexSelectionsSettled([npc("a"), npc("b")], { groupId: "g1" }, tZod);

    expect(result).toEqual({ created: [{ _id: "b" }], failedCount: 1 });
  });
});
