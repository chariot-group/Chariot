import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isSpaceChange, resolveSpaceFromRoute, resolveSpaceToApply } from "@/lib/spaceMode";

const sidebar = readFileSync(`${process.cwd()}/src/components/layout/Sidebar/SidebarEnvironment.tsx`, "utf8");

/** @see FR-sidebar-navigation (Space change announcement) */
describe("FR-sidebar-navigation — space change toast", () => {
  it("nominal: Player → GM by choosing a campaign is announced, like GM → Player", () => {
    expect(isSpaceChange("player", "gm")).toBe(true);
    expect(isSpaceChange("gm", "player")).toBe(true);
    expect(sidebar).toContain('t("environmentChanged", { space: t("gmSpace").toLocaleLowerCase() })');
    expect(sidebar).toContain('t("environmentChanged", { space: t("playerSpace").toLocaleLowerCase() })');
  });

  it("guard: choosing another campaign while already GM is not announced", () => {
    expect(isSpaceChange("gm", "gm")).toBe(false);
    expect(isSpaceChange("player", "player")).toBe(false);
  });

  it("edge: the mode is read before it is switched, so the announcement reflects the previous space", () => {
    const select = sidebar.slice(sidebar.indexOf("const handleCampaignSelect"));
    expect(select.indexOf('isSpaceChange(selectContextMode(store.getState()), "gm")')).toBeLessThan(
      select.indexOf('dispatch(setContextMode("gm"))'),
    );
  });
});

/** @see FR-sidebar-navigation (Space-owned routes) */
describe("FR-sidebar-navigation — space-owned routes", () => {
  it("nominal: a campaign route is GM, a player sheet outside a session is Player", () => {
    expect(resolveSpaceFromRoute("/fr/campaigns/c1/groups/g1/characters/x", false)).toBe("gm");
    expect(resolveSpaceFromRoute("/fr/campaigns/c1", false)).toBe("gm");
    expect(resolveSpaceFromRoute("/fr/characters/x", false)).toBe("player");
  });

  it("edge: browser back from a campaign to a player sheet, and the reverse, sets the route's space", () => {
    expect(resolveSpaceToApply("/fr/characters/x", false, "gm", true)).toBe("player");
    expect(resolveSpaceToApply("/fr/campaigns/c1/groups/g1/characters/y", false, "player", true)).toBe("gm");
  });

  it("edge: the GM's session view of a player's sheet keeps the GM space", () => {
    expect(resolveSpaceFromRoute("/fr/characters/x", true)).toBeNull();
    expect(resolveSpaceToApply("/fr/characters/x", true, "gm", true)).toBeNull();
  });

  it("race: a switch made with the space buttons is kept until the route changes", () => {
    // « Joueur » clicked on a campaign page: mode already Player, URL still the campaign one.
    expect(resolveSpaceToApply("/fr/campaigns/c1/groups/g1/characters/x", false, "player", false)).toBeNull();
  });

  it("guard: neutral routes keep the mode", () => {
    for (const path of [
      "/fr/welcome",
      "/fr/profile",
      "/fr/characters",
      "/fr/characters/new/players",
      "/fr/initiativeTracker",
    ]) {
      expect(resolveSpaceFromRoute(path, false)).toBeNull();
    }
    expect(resolveSpaceToApply("/fr/campaigns/c1", false, "gm", true)).toBeNull();
  });
});
