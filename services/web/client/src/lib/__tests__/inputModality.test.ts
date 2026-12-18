import { describe, expect, it } from "vitest";
import { INPUT_MODALITY_ATTRIBUTE, applyInputModality, modalityFromKey } from "@/lib/inputModality";

function fakeRoot() {
  const attributes = new Map<string, string>();
  let writes = 0;
  const root = {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      writes += 1;
      attributes.set(name, value);
    },
  } as unknown as HTMLElement;
  return { root, writes: () => writes };
}

describe("input modality (FR-frontend-design, accessibility)", () => {
  it("nominal: a pointer press then a key press switch the modality", () => {
    const { root } = fakeRoot();

    applyInputModality("pointer", root);
    expect(root.getAttribute(INPUT_MODALITY_ATTRIBUTE)).toBe("pointer");

    applyInputModality(modalityFromKey("Tab")!, root);
    expect(root.getAttribute(INPUT_MODALITY_ATTRIBUTE)).toBe("keyboard");
  });

  it("edge: modifier-only presses keep the current modality", () => {
    expect(modalityFromKey("Shift")).toBeNull();
    expect(modalityFromKey("Meta")).toBeNull();
    expect(modalityFromKey("Escape")).toBe("keyboard");
  });

  it("edge: the same modality is not rewritten on every event", () => {
    const { root, writes } = fakeRoot();

    applyInputModality("pointer", root);
    applyInputModality("pointer", root);

    expect(writes()).toBe(1);
  });
});
