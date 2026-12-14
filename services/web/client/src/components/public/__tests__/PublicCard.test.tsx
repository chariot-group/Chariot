import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PUBLIC_SECTION_SURFACE_CLASS, PublicCard, publicCardClass } from "@/components/public/PublicCard";

/** Chariot surfaces of the public pages (docs/design.md §2.5, FR-public-site — Chariot surfaces). */
describe("PublicCard", () => {
  it("nominal: on a background section, the card is the app Card on the card surface, without border", () => {
    const html = renderToStaticMarkup(<PublicCard>content</PublicCard>);
    expect(html).toContain('data-slot="card"');
    expect(html).toContain("rounded-[24px]");
    expect(html).toMatch(/class="[^"]*\bbg-card\b/);
    expect(html).not.toMatch(/\bborder\b|border-white/);
  });

  it("edge: on a card section, the card moves one step up the ladder and drops the Card default surface", () => {
    const html = renderToStaticMarkup(<PublicCard surface="card">content</PublicCard>);
    expect(html).toContain("bg-gray-middle-light");
    expect(html).not.toMatch(/\bbg-card\b/);
    expect(publicCardClass("card")).toContain("bg-gray-middle-light");
    expect(publicCardClass("card")).not.toMatch(/\bbg-card\b/);
  });

  it("guard: sections are opaque and borderless: only the alternating surface tells them apart", () => {
    expect(PUBLIC_SECTION_SURFACE_CLASS.card).toBe("bg-card");
    for (const value of [...Object.values(PUBLIC_SECTION_SURFACE_CLASS), publicCardClass(), publicCardClass("card")]) {
      expect(value).not.toMatch(/\/\d|border/);
    }
  });
});
