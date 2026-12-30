import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { badgeVariants } from "@/components/ui/badge";

const css = fs.readFileSync(path.join(process.cwd(), "src/app/(app)/[locale]/globals.css"), "utf8");
const darkStart = css.indexOf(":root {");
const lightStart = css.indexOf(':root[data-theme="light"] {', darkStart);
const blocks = {
  dark: css.slice(darkStart, lightStart),
  light: css.slice(lightStart, css.indexOf("}", lightStart)),
};

const hex = (block: string, name: string): string => {
  const value = block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim() ?? "";
  const ref = value.match(/^var\(--([a-z-]+)\)$/);
  return ref ? hex(block, ref[1]) : value;
};
const luminance = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("FR-frontend-design — secondary badge contrast", () => {
  it("uses the raised surface with the main text color", () => {
    const classes = badgeVariants({ variant: "secondary" });
    expect(classes).toContain("bg-gray-middle-light");
    expect(classes).toContain("text-foreground");
    expect(classes).not.toContain("bg-secondary");
  });

  it.each(["dark", "light"] as const)("reaches 4.5:1 in the %s theme", (theme) => {
    const text = hex(blocks[theme], "foreground");
    const fill = hex(blocks[theme], "gray-middle-light");
    expect(text).toMatch(/^#[0-9a-f]{6}$/i);
    expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
    expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
  });
});
