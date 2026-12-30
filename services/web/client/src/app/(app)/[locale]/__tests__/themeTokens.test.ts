import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const css = read("src/app/(app)/[locale]/globals.css");

describe("FR-frontend-design — shared theme tokens", () => {
  it("points the sans font to the app font variable", () => {
    expect(css).toContain("--font-sans: var(--font-inter-tight);");
    expect(read("src/lib/fonts.ts")).toContain('variable: "--font-inter-tight"');
  });

  it("declares purple as a theme color, so that opacity and state variants are generated", () => {
    expect(css).toContain("--color-purple: var(--purple);");
  });

  it("provides the font variable to every root that renders the app", () => {
    for (const file of ["src/app/(app)/[locale]/layout.tsx", "src/app/(public)/[locale]/layout.tsx", ".storybook/preview.tsx"]) {
      expect(read(file)).toContain("interTight.variable");
    }
  });
});
