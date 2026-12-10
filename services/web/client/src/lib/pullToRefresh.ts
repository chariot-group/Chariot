/**
 * Pull to refresh on touch devices: the app shell scrolls inside its content (`body` is `overflow-hidden h-dvh`), so
 * the browser's own gesture never fires. These helpers decide when the gesture starts, how far it goes and when it
 * reloads; `PullToRefresh` wires them to touch events.
 * @see FR-frontend-design (Touch devices)
 */

/** Indicator distance (px) past which releasing reloads the page. */
export const PULL_REFRESH_THRESHOLD = 70;
/** Longest indicator distance (px). */
export const PULL_REFRESH_MAX = 110;
/** The indicator moves at half the finger speed. */
const PULL_RESISTANCE = 0.5;

/** Marker an element sets while the gesture must not reload the page (form in edit mode, character creation). */
export const PULL_REFRESH_OFF_ATTRIBUTE = "data-pull-to-refresh";
export const PULL_REFRESH_OFF_SELECTOR = `[${PULL_REFRESH_OFF_ATTRIBUTE}="off"]`;

/** Open dialog, sheet (mobile sidebar), alert, menu or select list (some menus stay mounted while closed). */
export const PULL_REFRESH_OVERLAY_SELECTOR =
  ':is([role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"])[data-state="open"]';

/** Indicator distance for a finger moved by `dx` / `dy` px since the touch started; 0 when not pulling down. */
export function pullDistance(dx: number, dy: number) {
  if (dy <= 0 || Math.abs(dx) >= dy) return 0;
  return Math.min(dy * PULL_RESISTANCE, PULL_REFRESH_MAX);
}

export function shouldRefresh(distance: number) {
  return distance >= PULL_REFRESH_THRESHOLD;
}

/**
 * The gesture may start when every scrollable box between the touched element and `root` is at its top, and nothing
 * on the page turns it off (overlay open, form being edited).
 */
export function canStartPull(target: Element | null, root: Element, doc: Pick<Document, "querySelector">) {
  if (doc.querySelector(PULL_REFRESH_OVERLAY_SELECTOR) || doc.querySelector(PULL_REFRESH_OFF_SELECTOR)) return false;
  for (let node = target; node && node !== root; node = node.parentElement) {
    if (node.scrollTop > 0) return false;
  }
  return root.scrollTop <= 0;
}
