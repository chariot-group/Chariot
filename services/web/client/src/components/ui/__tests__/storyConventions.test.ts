import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIRECTORY = join(process.cwd(), "src/components/ui");
const stories = readdirSync(DIRECTORY)
  .filter((file) => file.endsWith(".stories.tsx"))
  .map((file) => ({ file, source: readFileSync(join(DIRECTORY, file), "utf8") }));

describe("story conventions", () => {
  it("finds the stories", () => {
    expect(stories.length).toBeGreaterThan(0);
  });

  it.each(stories)("$file sits in a catalog folder", ({ source }) => {
    expect(source).toMatch(/title: "UI\/(Actions|Forms|Overlays|Display|Layout)\/[A-Za-z]+"/);
  });

  it.each(stories)("$file has no link that would replace the whole Storybook", ({ source }) => {
    expect(source).not.toContain('href="#');
  });
});
