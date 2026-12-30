import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { NEEDS } from "@/../.storybook/introduction-needs";
import { shownCode, storySource } from "@/../.storybook/story-source";

const DIRECTORY = join(process.cwd(), "src/components/ui");
const read = (file: string) => readFileSync(join(DIRECTORY, file), "utf8");

describe("shown code of a story", () => {
  const code = storySource(read("skeleton.stories.tsx"), "ui-display-skeleton--loading-with-avatar");

  it("keeps the imports, the demo and the export of that story only", () => {
    expect(code).toContain("@/components/layout/Sidebar/SidebarLoadMoreButton");
    expect(code).toContain("function LoadMore(");
    expect(code).toContain("export const LoadingWithAvatar = ");
    expect(code).not.toContain("export const Idle");
    expect(code).not.toContain("const meta");
    expect(code).not.toContain("@storybook/nextjs-vite");
  });

  it("shows every export when none matches the story", () => {
    const all = storySource(read("skeleton.stories.tsx"), "ui-display-skeleton--unknown");
    expect(all).toContain("export const Idle = ");
    expect(all).toContain("export const Loading = ");
  });

  it("keeps the default code for an unknown file", () => {
    expect(shownCode({}, "./src/components/ui/nope.stories.tsx", "ui-nope--default", "fallback")).toBe("fallback");
    expect(shownCode({}, undefined, "ui-nope--default", "fallback")).toBe("fallback");
  });
});

describe("introduction page", () => {
  const titles = readdirSync(DIRECTORY)
    .filter((file) => file.endsWith(".stories.tsx"))
    .map((file) => read(file).match(/title: "UI\/([^"]+)"/)?.[1]);
  const linked = Object.values(NEEDS).flatMap((rows) => rows.flatMap(([, pages]) => [...pages]));

  it("links only components that have a story", () => {
    expect(linked.filter((page) => !titles.includes(page))).toEqual([]);
  });

  it("links every component of the catalog", () => {
    expect(titles.filter((title) => !(linked as string[]).includes(title!))).toEqual([]);
  });
});
