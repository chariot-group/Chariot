import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/components");
const sources = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))
  .map((file) => ({ file, source: readFileSync(resolve(root, file), "utf8") }));

/** Opening tags of one component, with their props. */
const openingTags = (component: string) =>
  sources.flatMap(({ file, source }) =>
    [...source.matchAll(new RegExp(`<${component}\\b(?:=>|[^>])*>`, "g"))].map(([tag]) => ({ file, tag })),
  );

/** Codex footers stack a selection summary above their actions below `lg`: their own documented layout. */
const CODEX_FOOTERS = ["character/MonsterCodexDialog.tsx", "character/tabContents/magic/CodexSpellSearchDialog.tsx"];

describe("FR-frontend-design — shared dialog conventions", () => {
  it("nominal: no dialog replaces the default background", () => {
    const tags = openingTags("DialogContent");
    expect(tags.length).toBeGreaterThan(30);
    expect(tags.filter(({ tag }) => /(?<![\w-:])bg-/.test(tag)).map(({ file }) => file)).toEqual([]);
  });

  it("guard: no dialog footer overrides its direction or spacing, so the button order is the same everywhere", () => {
    const overridden = openingTags("DialogFooter")
      .filter(({ file }) => !CODEX_FOOTERS.includes(file))
      .filter(({ tag }) => /(?<![\w-])(flex-(row|col)(-reverse)?|gap-\d)/.test(tag));
    expect(overridden.map(({ file }) => file)).toEqual([]);
  });

  it("edge: a stacked list of choices is not built on the footer", () => {
    const dialog = sources.find(({ file }) => file === "initiativeTracker/ConcentrationSaveDialog.tsx")!;
    expect(dialog.source).not.toContain("<DialogFooter");
  });
});
