import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

/**
 * Violet button contrast computed from the token file (FR-frontend-button-system, Accessibility: text/fill >= 4.5:1
 * at rest and on hover; docs/design.md 2.1: `primary-light` readable as text).
 */
const css = fs.readFileSync(path.join(process.cwd(), "src/app/(app)/[locale]/globals.css"), "utf8");
const darkStart = css.indexOf(":root {");
const lightStart = css.indexOf(':root[data-theme="light"] {', darkStart);
const darkBlock = css.slice(darkStart, lightStart);
const lightBlock = css.slice(lightStart, css.indexOf("}", lightStart));

const token = (block: string, name: string) => block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim() ?? "";
const hexOf = (block: string, name: string): string => {
  const value = token(block, name);
  const ref = value.match(/^var\(--([a-z-]+)\)$/);
  return ref ? hexOf(block, ref[1]) : value;
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (hex: string) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
const luminance = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const toOklab = ([r, g, b]: number[]) => {
  const [l, m, s] = [
    0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
    0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
    0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
  ].map(Math.cbrt);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromOklab = ([L, a, b]: number[]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => toLinear(Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255) / 255));
};
/** `color-mix(in oklab, var(--primary), white|black N%)` of `--primary-hover`. */
const hoverOf = (block: string) => {
  const mix = token(block, "primary-hover").match(/(white|black)\s+(\d+)%/);
  if (!mix) throw new Error("--primary-hover is not a color-mix");
  const [base, other] = [toOklab(rgb(hexOf(block, "primary"))), toOklab(rgb(mix[1] === "white" ? "#ffffff" : "#000000"))];
  const t = Number(mix[2]) / 100;
  return fromOklab(base.map((v, i) => v * (1 - t) + other[i] * t));
};

describe("violet tokens contrast", () => {
  it("dark: the violet button label reaches 4.5:1 at rest and on hover", () => {
    const fg = rgb(hexOf(darkBlock, "primary-foreground"));
    expect(contrast(rgb(hexOf(darkBlock, "primary")), fg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hoverOf(darkBlock), fg)).toBeGreaterThanOrEqual(4.5);
  });

  it("light: the violet button label reaches 4.5:1 at rest and on hover", () => {
    const fg = rgb(hexOf(lightBlock, "primary-foreground"));
    expect(contrast(rgb(hexOf(lightBlock, "primary")), fg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hoverOf(lightBlock), fg)).toBeGreaterThanOrEqual(4.5);
  });

  it("dark: violet text (primary-light) stays readable on the page and card surfaces", () => {
    const text = rgb(hexOf(darkBlock, "primary-light"));
    expect(contrast(text, rgb(hexOf(darkBlock, "background")))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, rgb(hexOf(darkBlock, "card")))).toBeGreaterThanOrEqual(4.5);
  });
});
