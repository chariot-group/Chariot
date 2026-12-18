import { describe, expect, it } from "vitest";
import { ALL_RELEASE_NOTES } from "@/data/release-notes/versions";
import {
  LATEST_RELEASE_DATE,
  latestReleaseDate,
  LEGAL_PAGES_UPDATED_AT,
  PUBLIC_PAGES_UPDATED_AT,
} from "@/content/public/contentDates";

describe("public content dates (FR-public-site — Indexing)", () => {
  it("nominal: the app pages follow the most recent release note", () => {
    const newest = ALL_RELEASE_NOTES.map((note) => note.date).sort().at(-1);
    expect(LATEST_RELEASE_DATE).toBe(newest);
    expect(latestReleaseDate([{ date: "2026-01-02" }, { date: "2026-03-04" }, { date: "2026-02-01" }], "x")).toBe("2026-03-04");
  });

  it("edge: without release notes the editorial date is used", () => {
    expect(latestReleaseDate([], PUBLIC_PAGES_UPDATED_AT)).toBe(PUBLIC_PAGES_UPDATED_AT);
  });

  it("failure guard: dates are ISO days, never in the future of the build", () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const date of [PUBLIC_PAGES_UPDATED_AT, LEGAL_PAGES_UPDATED_AT, LATEST_RELEASE_DATE]) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(date <= today).toBe(true);
    }
  });
});
