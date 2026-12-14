import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Loads the real TS module (Node strips the types); no copy of the logic.
const {
  buildUserDirectoryParams,
  DEFAULT_USER_DIRECTORY_FILTERS,
  newsletterExportFilename,
  toggleUserSort,
  USER_DIRECTORY_PAGE_SIZE,
} = await import(new URL("userDirectory.ts", import.meta.url).href);

describe("FR-admin-user-directory — client helpers", () => {
  it("nominal: default query sorts by registration date, newest first, without empty filters", () => {
    assert.deepEqual(buildUserDirectoryParams(DEFAULT_USER_DIRECTORY_FILTERS), {
      sort: "registeredAt",
      order: "desc",
      page: 1,
      limit: USER_DIRECTORY_PAGE_SIZE,
    });
  });

  it("nominal: search and filters are sent when set", () => {
    const params = buildUserDirectoryParams({
      ...DEFAULT_USER_DIRECTORY_FILTERS,
      search: "  alice ",
      verified: "no",
      newsletter: "yes",
      page: 3,
    });
    assert.equal(params.search, "alice");
    assert.equal(params.verified, "no");
    assert.equal(params.newsletter, "yes");
    assert.equal(params.page, 3);
  });

  it("edge: blank search is left out", () => {
    assert.equal("search" in buildUserDirectoryParams({ ...DEFAULT_USER_DIRECTORY_FILTERS, search: "   " }), false);
  });

  it("nominal: clicking the active column flips the order, another column starts descending", () => {
    assert.deepEqual(toggleUserSort({ sort: "registeredAt", order: "desc" }, "registeredAt"), {
      sort: "registeredAt",
      order: "asc",
    });
    assert.deepEqual(toggleUserSort({ sort: "registeredAt", order: "asc" }, "lastSeenAt"), {
      sort: "lastSeenAt",
      order: "desc",
    });
  });

  it("nominal: export file name carries the local date", () => {
    assert.equal(newsletterExportFilename(new Date(2026, 0, 5, 23, 30)), "chariot-newsletter-2026-01-05.csv");
  });
});
