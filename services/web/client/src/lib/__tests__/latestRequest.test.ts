import { describe, expect, it } from "vitest";
import { createLatestRequestGuard } from "@/lib/latestRequest";

/** FR-sidebar-quick-links — Visibility: a list answered after a space switch must not replace the new space's list. */
describe("createLatestRequestGuard", () => {
  it("nominal: a single request is the latest", () => {
    const guard = createLatestRequestGuard();
    const token = guard.start();
    expect(guard.isLatest(token)).toBe(true);
  });

  it("race: the earlier request is stale once a newer one started, whatever the answer order", () => {
    const guard = createLatestRequestGuard();
    const campaignA = guard.start();
    const campaignB = guard.start();
    // B answers first, then the late answer of A arrives: only B applies.
    expect(guard.isLatest(campaignB)).toBe(true);
    expect(guard.isLatest(campaignA)).toBe(false);
  });

  it("guard: each guard counts its own requests", () => {
    const first = createLatestRequestGuard();
    const second = createLatestRequestGuard();
    const token = first.start();
    second.start();
    second.start();
    expect(first.isLatest(token)).toBe(true);
    expect(second.isLatest(token)).toBe(false);
  });
});
