import { describe, expect, it } from "vitest";
import { resolveSelectPosition } from "@/components/ui/select";

/** @see FR-frontend-design (Touch devices) */
describe("FR-frontend-design — select opened by a tap", () => {
  it("nominal: on a touch device the list opens below its field", () => {
    expect(resolveSelectPosition("item-aligned", { portalled: true, isTouch: true })).toBe("popper");
  });

  it("edge: with a mouse, the requested position is kept", () => {
    expect(resolveSelectPosition("item-aligned", { portalled: true, isTouch: false })).toBe("item-aligned");
    expect(resolveSelectPosition(undefined, { portalled: true, isTouch: false })).toBeUndefined();
  });

  it("guard: a non-portalled list always uses popper", () => {
    expect(resolveSelectPosition("item-aligned", { portalled: false, isTouch: false })).toBe("popper");
  });
});
