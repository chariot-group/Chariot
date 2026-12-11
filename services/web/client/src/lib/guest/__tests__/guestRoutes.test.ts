import { describe, expect, it } from "vitest";
import { buildGuestCharacterPageUrl, guestCharacterPath, isGuestRoute } from "@/lib/guest/guestRoutes";

const TOKEN = "-seeHTilfzQfi3_15Vt2DJStYQZSt0bMpuouEH0RrpI";

describe("guestRoutes — FR-character-builder-guest (Access without an account)", () => {
  it("nominal: the Player space builder and the guest sheet page are open without an account, in every locale", () => {
    expect(isGuestRoute("/fr/characters/new/builder")).toBe(true);
    expect(isGuestRoute("/en/characters/new/builder/")).toBe(true);
    expect(isGuestRoute(`/es/characters/guest/${TOKEN}`)).toBe(true);
  });

  it("edge: every other page still needs an account (campaign builder, sheets, forms, level-up)", () => {
    for (const path of [
      "/fr/characters",
      "/fr/welcome",
      "/fr/characters/new/players",
      "/fr/characters/abc123",
      "/fr/characters/abc123/level-up",
      "/fr/campaigns/c1/groups/g1/characters/new/builder",
      "/fr/characters/new/builder/extra",
      "/de/characters/new/builder",
      "/characters/new/builder",
    ]) {
      expect(isGuestRoute(path), path).toBe(false);
    }
  });

  it("failure: no path is not a guest route", () => {
    expect(isGuestRoute(null)).toBe(false);
    expect(isGuestRoute(undefined)).toBe(false);
  });

  it("nominal: the QR code URL of a guest sheet keeps the locale and the token", () => {
    expect(buildGuestCharacterPageUrl("http://localhost:3000/", "fr", TOKEN)).toBe(
      `http://localhost:3000/fr/characters/guest/${TOKEN}`,
    );
    expect(buildGuestCharacterPageUrl("https://app.chariot.tools", " ", TOKEN)).toBe(
      `https://app.chariot.tools/fr/characters/guest/${TOKEN}`,
    );
    expect(guestCharacterPath(TOKEN)).toBe(`/characters/guest/${TOKEN}`);
  });
});
