import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deleteCampaignFromSpaceMenu,
  restoreSpaceMenuFocus,
  type CampaignDeletionDeps,
  type FocusableTrigger,
} from "@/components/layout/Sidebar/spaceMenu";

const environment = readFileSync(
  resolve(process.cwd(), "src/components/layout/Sidebar/SidebarEnvironment.tsx"),
  "utf8",
);

function makeTrigger(overrides: Partial<{ isConnected: boolean; rects: number; hiddenAncestor: boolean }> = {}) {
  const { isConnected = true, rects = 1, hiddenAncestor = false } = overrides;
  const focus = vi.fn<(options?: FocusOptions) => void>();
  const trigger: FocusableTrigger = {
    isConnected,
    getClientRects: () => ({ length: rects }),
    closest: () => (hiddenAncestor ? {} : null),
    focus,
  };
  return Object.assign(trigger, { focus });
}

function makeDeletionDeps(overrides: Partial<CampaignDeletionDeps> = {}) {
  const calls: string[] = [];
  const deps: CampaignDeletionDeps = {
    isDisplayed: false,
    deleteCampaign: vi.fn(async () => {
      calls.push("delete");
    }),
    refreshCampaigns: vi.fn(async () => {
      calls.push("refresh");
      return [{ _id: "other" }];
    }),
    onDeleted: vi.fn(() => {
      calls.push("closed");
    }),
    switchToPlayerSpace: vi.fn(async () => {
      calls.push("player-space");
    }),
    leaveDeletedCampaign: vi.fn(async () => {
      calls.push("leave");
    }),
    ...overrides,
  };
  return { deps, calls };
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** @see FR-sidebar-context-actions — GM space menu closing */
describe("GM space menu — closing after an action", () => {
  describe("wiring in SidebarEnvironment", () => {
    it("nominal: the menu is controlled and choosing a campaign closes it first", () => {
      expect(environment).toMatch(/<DropdownMenu\s+open=\{isSpaceMenuOpen\}\s+onOpenChange=\{setIsSpaceMenuOpen\}>/);
      expect(environment).toMatch(
        /const handleCampaignSelect = async \(campaignId: string\) => \{\s+closeSpaceMenu\(\);/,
      );
      // Enter / Space on the row button fire the same click handler.
      expect(environment).toContain("onSelect={() => void handleCampaignSelect(campaign._id)}");
    });

    it("nominal: creating or editing a campaign closes the menu once the dialog succeeded", () => {
      expect(environment).toMatch(
        /<CreateCampaignDialog\s+open=\{isCreateCampaignOpen\}[\s\S]*?onCreated=\{closeSpaceMenu\}/,
      );
      expect(environment).toMatch(/onUpdated=\{async \(\) => \{\s+await refreshCampaigns\(\);\s+closeSpaceMenu\(\);/);
      // The create dialog lives outside the menu content so closing the menu cannot unmount it.
      const menuContent = environment.match(/<DropdownMenuContent[\s\S]*?<\/DropdownMenuContent>/)?.[0] ?? "";
      expect(menuContent).not.toContain("<CreateCampaignDialog");
    });

    it("nominal: deleting closes the confirmation and the menu, and focus goes back to the trigger", () => {
      expect(environment).toMatch(/onDeleted: \(\) => \{\s+setCampaignPendingDelete\(null\);\s+closeSpaceMenu\(\);/);
      expect(environment).toContain("ref={spaceMenuTriggerRef}");
      expect(environment).toContain(
        "restoreSpaceMenuFocus(spaceMenuTriggerRef.current, document.activeElement, document.body)",
      );
    });
  });

  describe("deleteCampaignFromSpaceMenu", () => {
    it("nominal: deleting another campaign closes the menu and keeps the current view", async () => {
      const { deps, calls } = makeDeletionDeps();

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("kept-view");

      expect(calls).toEqual(["delete", "refresh", "closed"]);
      expect(deps.leaveDeletedCampaign).not.toHaveBeenCalled();
      expect(deps.switchToPlayerSpace).not.toHaveBeenCalled();
    });

    it("edge: deleting the displayed campaign closes the menu before leaving its URL", async () => {
      const { deps, calls } = makeDeletionDeps({ isDisplayed: true });

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("left-deleted-campaign");

      expect(calls).toEqual(["delete", "refresh", "closed", "leave"]);
    });

    it("edge: deleting the last campaign closes the menu before switching to the Player space", async () => {
      const { deps, calls } = makeDeletionDeps({
        isDisplayed: true,
        refreshCampaigns: vi.fn(async () => {
          calls.push("refresh");
          return [];
        }),
      });

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("last-campaign");

      expect(calls).toEqual(["delete", "refresh", "closed", "player-space"]);
      expect(deps.leaveDeletedCampaign).not.toHaveBeenCalled();
    });

    it("edge: a missing refreshed list counts as no campaign left", async () => {
      const { deps } = makeDeletionDeps({ refreshCampaigns: vi.fn(async () => null) });

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("last-campaign");
    });

    it("failure: a redirection error after a successful deletion keeps the menu closed and is logged", async () => {
      const logged = vi.spyOn(console, "error").mockImplementation(() => {});
      const { deps } = makeDeletionDeps({
        isDisplayed: true,
        leaveDeletedCampaign: vi.fn(async () => {
          throw new Error("navigation");
        }),
      });

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("left-deleted-campaign");

      expect(deps.onDeleted).toHaveBeenCalledOnce();
      expect(logged).toHaveBeenCalledWith("Error leaving deleted campaign:", expect.any(Error));
    });

    it("failure: a deletion error closes nothing so the GM can retry or cancel", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { deps } = makeDeletionDeps({
        deleteCampaign: vi.fn(async () => {
          throw new Error("network");
        }),
      });

      await expect(deleteCampaignFromSpaceMenu(deps)).resolves.toBe("failed");

      expect(deps.onDeleted).not.toHaveBeenCalled();
      expect(deps.refreshCampaigns).not.toHaveBeenCalled();
      expect(deps.switchToPlayerSpace).not.toHaveBeenCalled();
      expect(deps.leaveDeletedCampaign).not.toHaveBeenCalled();
    });
  });

  describe("restoreSpaceMenuFocus", () => {
    const body = { isConnected: true };

    it("nominal: focus lost on the body goes back to the visible trigger", () => {
      const trigger = makeTrigger();

      expect(restoreSpaceMenuFocus(trigger, body, body)).toBe(true);
      expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it("edge: focus on a removed element (closed menu row) goes back to the trigger", () => {
      const trigger = makeTrigger();

      expect(restoreSpaceMenuFocus(trigger, { isConnected: false }, body)).toBe(true);
      expect(restoreSpaceMenuFocus(makeTrigger(), null, body)).toBe(true);
    });

    it("edge: focus already on a visible element is left alone", () => {
      const trigger = makeTrigger();

      expect(restoreSpaceMenuFocus(trigger, { isConnected: true }, body)).toBe(false);
      expect(trigger.focus).not.toHaveBeenCalled();
    });

    it("guard: a trigger that is not visible (closed drawer, hidden page) is never focused", () => {
      for (const trigger of [
        makeTrigger({ isConnected: false }),
        makeTrigger({ rects: 0 }),
        makeTrigger({ hiddenAncestor: true }),
      ]) {
        expect(restoreSpaceMenuFocus(trigger, body, body)).toBe(false);
        expect(trigger.focus).not.toHaveBeenCalled();
      }
      expect(restoreSpaceMenuFocus(null, body, body)).toBe(false);
    });
  });
});
