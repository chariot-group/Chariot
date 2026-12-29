import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  canReachRange,
  computeSteppedValue,
  isDigitsText,
  isNonDigitKey,
  NumberInput,
} from "@/components/ui/number-input";
import { Input } from "@/components/ui/input";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const stepInput = (value: string, { step = "", min = "", max = "" } = {}) => ({ value, step, min, max });

describe("NumberInput — stepper value", () => {
  it("nominal: increments and decrements by the step", () => {
    expect(computeSteppedValue(stepInput("4", { step: "2" }), "up")).toBe("6");
    expect(computeSteppedValue(stepInput("4", { step: "2" }), "down")).toBe("2");
  });

  it("edge: clamps to min and max", () => {
    expect(computeSteppedValue(stepInput("0", { min: "0" }), "down")).toBe("0");
    expect(computeSteppedValue(stepInput("20", { max: "20" }), "up")).toBe("20");
  });

  it("edge: keeps the decimal precision of the value or the step", () => {
    expect(computeSteppedValue(stepInput("1.5", { step: "0.1" }), "up")).toBe("1.6");
    expect(computeSteppedValue(stepInput("9.14"), "down")).toBe("8.14");
  });

  it("failure: falls back to step 1 and base 0 on invalid attributes or empty value", () => {
    expect(computeSteppedValue(stepInput("3", { step: "any" }), "up")).toBe("4");
    expect(computeSteppedValue(stepInput("", { step: "-2" }), "up")).toBe("1");
  });
});

describe("NumberInput — field frame", () => {
  it("nominal: icon, input, unit and stepper live in one frame that owns focus and invalid state", () => {
    const html = renderToStaticMarkup(
      <NumberInput
        id="speed"
        aria-invalid
        startAdornment={<svg data-testid="icon" />}
        endAdornment="m"
      />,
    );

    const frame = html.match(/<div data-slot="number-input"[^>]*>/)?.[0] ?? "";
    expect(frame).toContain("focus-within:border");
    expect(frame).toContain("has-[input[aria-invalid=true]]:border-destructive");
    expect(html.indexOf('data-slot="number-input-start"')).toBeLessThan(html.indexOf('id="speed"'));
    expect(html.indexOf('id="speed"')).toBeLessThan(html.indexOf('data-slot="number-input-end"'));
    expect(html.indexOf('data-slot="number-input-end"')).toBeLessThan(html.indexOf('data-slot="number-input-stepper"'));
    expect(html).toContain('aria-invalid="true"');
  });

  it("edge: stepper has no border or divider and stays out of the tab order", () => {
    const html = renderToStaticMarkup(<NumberInput aria-label="Level" />);
    const stepper = html.slice(html.indexOf('data-slot="number-input-stepper"'));

    expect(stepper).not.toContain("border-l");
    expect(stepper).not.toContain("h-px");
    expect(stepper.match(/tabindex="-1"/g)).toHaveLength(2);
    expect(html).not.toContain('data-slot="number-input-start"');
    expect(html).not.toContain('data-slot="number-input-end"');
  });

  it("failure: disabled field disables the input and both stepper buttons", () => {
    const html = renderToStaticMarkup(
      <NumberInput
        aria-label="Level"
        disabled
      />,
    );

    expect(html).toContain("data-disabled");
    expect(html.match(/disabled=""/g)).toHaveLength(3);
  });

  it("nominal: Input type=number delegates to NumberInput, other types stay native", () => {
    expect(renderToStaticMarkup(<Input type="number" />)).toContain('data-slot="number-input"');
    expect(renderToStaticMarkup(<Input type="text" />)).not.toContain('data-slot="number-input"');
  });
});

/** @see FR-ruleset-character-builder — Web builder UI (abilityAllocation, Dice roll: digits only) */
describe("NumberInput — digitsOnly", () => {
  const key = (value: string, modifiers: Partial<Record<"ctrlKey" | "metaKey" | "altKey", boolean>> = {}) => ({
    key: value,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...modifiers,
  });

  it("nominal: digits are typed and a digits-only text is pasted", () => {
    expect(["0", "1", "5", "9"].some((digit) => isNonDigitKey(key(digit)))).toBe(false);
    expect(isDigitsText("15")).toBe(true);
    expect(isDigitsText(" 18 ")).toBe(true);
  });

  it("edge: named keys and shortcuts are let through", () => {
    for (const named of ["Backspace", "Delete", "ArrowUp", "ArrowLeft", "Tab", "Enter", "Home"]) {
      expect(isNonDigitKey(key(named))).toBe(false);
    }
    expect(isNonDigitKey(key("v", { ctrlKey: true }))).toBe(false);
    expect(isNonDigitKey(key("a", { metaKey: true }))).toBe(false);
  });

  it("failure: letters, signs, separators and the exponent are blocked, typed or pasted", () => {
    for (const blocked of ["a", "e", "E", "+", "-", ".", ",", " "]) {
      expect(isNonDigitKey(key(blocked))).toBe(true);
    }
    for (const text of ["-3", "1.5", "1e2", "abc", ""]) {
      expect(isDigitsText(text)).toBe(false);
    }
  });

  it("edge: the option is not rendered as a DOM attribute", () => {
    const html = renderToStaticMarkup(
      <NumberInput
        id="score"
        digitsOnly
      />,
    );
    expect(html.toLowerCase()).not.toContain("digitsonly");
    expect(html).toContain('type="number"');
  });
});

/** @see FR-ruleset-character-builder — Web builder UI (abilityAllocation, Dice roll: impossible values) */
describe("NumberInput — canReachRange (dice roll 3–18)", () => {
  it("nominal: a value in range, or a prefix of one, is let through", () => {
    for (const text of ["3", "9", "15", "18", "1", ""]) expect(canReachRange(text, 3, 18)).toBe(true);
  });

  it("edge: without bounds any digits pass; a two-digit range accepts its own prefixes only", () => {
    expect(canReachRange("123", null, null)).toBe(true);
    expect(canReachRange("5", 10, 59)).toBe(true);
    expect(canReachRange("6", 10, 59)).toBe(false);
  });

  it("failure: above the maximum, a leading zero or a dead end below the minimum is blocked", () => {
    for (const text of ["19", "25", "99", "0", "05", "2", "100", "1a"]) expect(canReachRange(text, 3, 18)).toBe(false);
  });
});
