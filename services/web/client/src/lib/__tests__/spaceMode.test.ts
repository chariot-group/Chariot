import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isSpaceChange } from "@/lib/spaceMode";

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
