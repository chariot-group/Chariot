import { describe, expect, it } from "vitest";
import {
  canStartPull,
  PULL_REFRESH_MAX,
  PULL_REFRESH_OFF_SELECTOR,
  PULL_REFRESH_OVERLAY_SELECTOR,
  PULL_REFRESH_THRESHOLD,
  pullDistance,
  shouldRefresh,
} from "@/lib/pullToRefresh";

type Node = { scrollTop: number; parentElement: Node | null };

/** root > scroller > target, with the given scroll positions. */
function tree(rootTop = 0, scrollerTop = 0) {
  const root: Node = { scrollTop: rootTop, parentElement: null };
  const scroller: Node = { scrollTop: scrollerTop, parentElement: root };
  const target: Node = { scrollTop: 0, parentElement: scroller };
  return { root: root as unknown as Element, target: target as unknown as Element };
}

const docWith = (...present: string[]) => ({
  querySelector: (selector: string) => (present.some((part) => selector.includes(part)) ? ({} as Element) : null),
});

/** @see FR-frontend-design (Touch devices) */
describe("FR-frontend-design — pull to refresh", () => {
  it("nominal: pulling down from the top past the threshold reloads", () => {
    const { root, target } = tree();
    expect(canStartPull(target, root, docWith())).toBe(true);

    const distance = pullDistance(0, 200);
    expect(distance).toBeGreaterThanOrEqual(PULL_REFRESH_THRESHOLD);
    expect(shouldRefresh(distance)).toBe(true);
  });

  it("edge: below the threshold, releasing does nothing; the indicator is capped", () => {
    expect(shouldRefresh(pullDistance(0, 100))).toBe(false);
    expect(pullDistance(0, 10_000)).toBe(PULL_REFRESH_MAX);
  });

  it("edge: upward or mostly horizontal moves do not pull", () => {
    expect(pullDistance(0, -50)).toBe(0);
    expect(pullDistance(120, 80)).toBe(0);
  });

  it("edge: a scrolled box under the finger does not start the gesture", () => {
    const scrolled = tree(0, 40);
    expect(canStartPull(scrolled.target, scrolled.root, docWith())).toBe(false);
    const rootScrolled = tree(10, 0);
    expect(canStartPull(rootScrolled.target, rootScrolled.root, docWith())).toBe(false);
  });

  it("edge: only open overlays block the gesture (closed menus stay mounted)", () => {
    expect(PULL_REFRESH_OVERLAY_SELECTOR).toContain('[data-state="open"]');
  });

  it("guard: a form in edit mode or an open dialog turns the gesture off", () => {
    const { root, target } = tree();
    expect(canStartPull(target, root, docWith(PULL_REFRESH_OFF_SELECTOR))).toBe(false);
    expect(canStartPull(target, root, docWith(PULL_REFRESH_OVERLAY_SELECTOR))).toBe(false);
  });
});
