import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createSidebarMenuActionFocus } from "@/components/layout/Sidebar/shared/SidebarItemWithActions";

const closeEvent = () => ({ preventDefault: vi.fn() });

/** @see FR-sidebar-context-actions (Focus after a menu action) */
describe("FR-sidebar-context-actions — focus after a menu action", () => {
  it("nominal: the chosen action runs once the menu has closed, without focus going back to the row", () => {
    const focus = createSidebarMenuActionFocus();
    const action = vi.fn();
    const event = closeEvent();

    focus.onActionChosen(action);
    expect(action).not.toHaveBeenCalled();
    focus.onCloseAutoFocus(event);

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(action).toHaveBeenCalledOnce();
  });

  it("edge: the next close without an action returns focus to the row again", () => {
    const focus = createSidebarMenuActionFocus();
    const action = vi.fn();
    focus.onActionChosen(action);
    focus.onCloseAutoFocus(closeEvent());
    const next = closeEvent();

    focus.onCloseAutoFocus(next);

    expect(next.preventDefault).not.toHaveBeenCalled();
    expect(action).toHaveBeenCalledOnce();
  });

  it("guard: closing the menu with Escape (no action) keeps the default focus return", () => {
    const event = closeEvent();
    createSidebarMenuActionFocus().onCloseAutoFocus(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("nominal: the context and overflow menus all use it", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/components/layout/Sidebar/shared/SidebarItemWithActions.tsx"),
      "utf8",
    );
    expect(source.match(/onCloseAutoFocus=\{onCloseAutoFocus\}/g)).toHaveLength(3);
    expect(source.match(/onActionChosen=\{onActionChosen\}/g)).toHaveLength(3);
  });
});
