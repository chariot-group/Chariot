import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Player } from "@/types/character";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }));
vi.mock("@/services/ApiService", () => ({ default: () => api }));

import guestCharacterService, {
  guestErrorStatus,
  guestSheetAsPlayer,
  type GuestCharacterSheet,
} from "@/services/GuestCharacterService";

const TOKEN = "-seeHTilfzQfi3_15Vt2DJStYQZSt0bMpuouEH0RrpI";
const header = { headers: { "X-Guest-Token": TOKEN } };

describe("GuestCharacterService — FR-character-builder-guest", () => {
  beforeEach(() => {
    for (const mock of Object.values(api)) mock.mockReset();
  });

  it("nominal: creates without token, then reads, updates and saves with the token in a header (never in the URL)", async () => {
    api.post.mockResolvedValue({ data: { data: { token: TOKEN, status: "unsaved" } } });
    api.get.mockResolvedValue({ data: { data: { status: "saved", characterId: "c1" } } });
    api.put.mockResolvedValue({ data: { data: { status: "unsaved" } } });

    expect((await guestCharacterService.create({ firstname: "Brannok" })).token).toBe(TOKEN);
    expect(await guestCharacterService.get(TOKEN)).toEqual({ status: "saved", characterId: "c1" });
    await guestCharacterService.update(TOKEN, { firstname: "Brannok" });
    await guestCharacterService.saveToAccount(TOKEN, { firstname: "Brannok" });

    expect(api.post).toHaveBeenNthCalledWith(1, "/guest-characters", { firstname: "Brannok" }, undefined);
    expect(api.get).toHaveBeenCalledWith("/guest-characters/current", header);
    expect(api.put).toHaveBeenCalledWith("/guest-characters/current", { firstname: "Brannok" }, header);
    expect(api.post).toHaveBeenNthCalledWith(2, "/guest-characters/current/save", { firstname: "Brannok" }, header);
    for (const call of [...api.get.mock.calls, ...api.put.mock.calls, ...api.post.mock.calls]) {
      expect(String(call[0])).not.toContain(TOKEN);
    }
  });

  it("nominal: the Turnstile token goes in its own header on creation only (Anti-abuse)", async () => {
    api.post.mockResolvedValue({ data: { data: { token: TOKEN, status: "unsaved" } } });
    await guestCharacterService.create({ firstname: "Brannok" }, "turnstile-token");
    expect(api.post).toHaveBeenCalledWith(
      "/guest-characters",
      { firstname: "Brannok" },
      { headers: { "X-Turnstile-Token": "turnstile-token" } },
    );
  });

  it("edge: a guest sheet is shown as a Player without id, photo nor group", () => {
    const player = guestSheetAsPlayer({ firstname: "Brannok" } as GuestCharacterSheet) as Player;
    expect(player).toMatchObject({ _id: "", avatar: "", groups: [], firstname: "Brannok" });
  });

  it("failure: the HTTP status of a refused call is read, a network error has none", async () => {
    api.put.mockRejectedValue({ response: { status: 409 } });
    const error = await guestCharacterService.update(TOKEN, {}).catch((caught: unknown) => caught);
    expect(guestErrorStatus(error)).toBe(409);
    expect(guestErrorStatus(new Error("network"))).toBeUndefined();
  });
});
