import { describe, expect, it } from "vitest";
import { numberAnswer, numberFieldText } from "@/lib/characterBuilder/numberDraft";

/**
 * Typing a number in the builder: the starting value (class levels, 1) can be erased and replaced directly.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: Typing a number)
 */
describe("builder number typing — FR-ruleset-character-builder (Fields: Typing a number)", () => {
  it("nominal: « 5 » typed after erasing the 1 is shown and answered at once", () => {
    expect(numberFieldText("5", "1")).toBe("5");
    expect(numberAnswer("5")).toBe(5);
  });

  it("edge: an erased field stays empty while typing, then shows its starting value once the focus leaves", () => {
    // While typing: the draft is empty, the answer is cleared, the evaluated value (starting 1) is not shown.
    expect(numberAnswer("")).toBeUndefined();
    expect(numberFieldText("", "1")).toBe("");
    // Focus left (draft dropped): the evaluated value comes back.
    expect(numberFieldText(null, "1")).toBe("1");
  });

  it("failure guard: an invalid or blank text gives no answer, an out-of-range number is kept for the validation", () => {
    expect(numberAnswer("   ")).toBeUndefined();
    expect(numberAnswer("abc")).toBeUndefined();
    // The range is checked by the engine (field error), never silently corrected while typing.
    expect(numberAnswer("25")).toBe(25);
  });
});
