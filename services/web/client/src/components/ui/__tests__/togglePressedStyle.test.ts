import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(`${process.cwd()}/src/components/${file}`, "utf8");
const tracker = read("initiativeTracker/InitiativeTrackerTable.tsx");
const action = read("character/tabContents/battle/shared/ActionUpdateSection.tsx");
const builder = read("characterBuilder/fields/ValueField.tsx");

/** @see FR-frontend-button-system (Two-state controls) */
describe("FR-frontend-button-system — visible pressed state of toggle buttons", () => {
  it("nominal: tracker selection modes and the damage « AUTO » bonus use the pressed style", () => {
    expect(tracker).toContain("className={cn(pressed && toggleButtonPressedClassName)}");
    expect(action).toContain("damage?.applyAbilityBonus && toggleButtonPressedClassName");
  });

  it("edge: a builder suggestion is a segmented choice, primary once chosen", () => {
    expect(builder).toContain('variant={value === suggestion ? "primary" : "secondary"}');
    expect(builder).toContain("aria-pressed={value === suggestion}");
  });

  it("guard: the « AUTO » on/off toggle no longer switches to the segmented primary fill, and none is violet", () => {
    expect(action).not.toContain('variant={damage?.applyAbilityBonus ? "primary" : "secondary"}');
    for (const code of [tracker, action, builder]) expect(code).not.toMatch(/aria-pressed[^>]*variant="accent"/);
  });
});
