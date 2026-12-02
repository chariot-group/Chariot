/**
 * GM space menu (« Espace maître du jeu ») closing logic — FR-sidebar-context-actions, « GM space menu closing ».
 * Kept free of React so it can be unit-tested without a DOM.
 */

/** Minimal element shape used to restore focus (an `HTMLElement` in the browser). */
export interface FocusableTrigger {
  isConnected: boolean;
  getClientRects(): { length: number };
  closest(selector: string): unknown;
  focus(options?: FocusOptions): void;
}

/** Ancestors that hide the trigger from users or assistive technologies. */
const HIDDEN_ANCESTOR_SELECTOR = '[aria-hidden="true"], [inert]';

/** True when the trigger is in the page, rendered and not hidden from assistive technologies. */
export function isTriggerFocusable(trigger: FocusableTrigger | null | undefined): trigger is FocusableTrigger {
  if (!trigger?.isConnected) return false;
  if (trigger.getClientRects().length === 0) return false;
  return !trigger.closest(HIDDEN_ANCESTOR_SELECTOR);
}

/**
 * After the menu closes following an action, gives focus back to the trigger when focus was lost
 * (body, detached element). Leaves focus alone when it already sits on a visible element (e.g. a dialog
 * or the page the app navigated to) or when the trigger is not visible (closed mobile drawer).
 * Returns whether the trigger was focused.
 */
export function restoreSpaceMenuFocus(
  trigger: FocusableTrigger | null | undefined,
  activeElement: { isConnected: boolean } | null,
  body: unknown,
): boolean {
  const focusLost = !activeElement || activeElement === body || !activeElement.isConnected;
  if (!focusLost || !isTriggerFocusable(trigger)) return false;
  trigger.focus({ preventScroll: true });
  return true;
}

export type CampaignDeletionOutcome = "last-campaign" | "left-deleted-campaign" | "kept-view" | "failed";

export interface CampaignDeletionDeps {
  /** Deleted campaign is the selected one, or the one currently displayed (URL). */
  isDisplayed: boolean;
  deleteCampaign: () => Promise<unknown>;
  /** Refreshes the menu list and returns the remaining campaigns. */
  refreshCampaigns: () => Promise<readonly unknown[] | null | undefined>;
  /** Closes the confirmation and the GM space menu (called once the deletion succeeded). */
  onDeleted: () => void;
  /** Last campaign deleted: switch to the Player space. */
  switchToPlayerSpace: () => Promise<void>;
  /** Displayed campaign deleted: leave its URL. */
  leaveDeletedCampaign: () => Promise<void>;
}

/**
 * Deletes a campaign from the GM space menu. The menu closes as soon as the deletion succeeds, before the
 * app changes page or space; on failure nothing closes so the GM can retry or cancel.
 */
export async function deleteCampaignFromSpaceMenu(deps: CampaignDeletionDeps): Promise<CampaignDeletionOutcome> {
  let remaining: readonly unknown[] | null | undefined;
  try {
    await deps.deleteCampaign();
    remaining = await deps.refreshCampaigns();
  } catch (error) {
    console.error("Error deleting campaign:", error);
    return "failed";
  }

  deps.onDeleted();

  const outcome: CampaignDeletionOutcome =
    (remaining?.length ?? 0) === 0 ? "last-campaign" : deps.isDisplayed ? "left-deleted-campaign" : "kept-view";
  try {
    if (outcome === "last-campaign") await deps.switchToPlayerSpace();
    else if (outcome === "left-deleted-campaign") await deps.leaveDeletedCampaign();
  } catch (error) {
    // The campaign is gone and the menu already closed: only the redirection failed.
    console.error("Error leaving deleted campaign:", error);
  }
  return outcome;
}
