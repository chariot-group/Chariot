import fs from "fs";
import path from "path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import ThemeInitScript from "@/components/theme/ThemeInitScript";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

describe("FR-frontend-design — color theme across locale changes", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is an executable script in the server HTML", () => {
    const html = renderToStaticMarkup(<ThemeInitScript />);
    expect(html).toContain('<script type="text/javascript">');
    expect(html).toContain("chariot_theme");
  });

  it("is a data block when the root layout is rendered in the browser", () => {
    vi.stubGlobal("window", {});
    expect(renderToStaticMarkup(<ThemeInitScript />)).toContain('<script type="text/plain">');
  });

  it("is a client component, so that the browser render takes the data block branch", () => {
    expect(read("src/components/theme/ThemeInitScript.tsx").startsWith('"use client";')).toBe(true);
  });

  it("applies the stored theme again when the layout is mounted again", () => {
    expect(read("src/components/theme/ThemeSync.tsx")).toMatch(/useLayoutEffect\(\(\) => \{\s*applyStoredTheme\(\);/);
  });
});
