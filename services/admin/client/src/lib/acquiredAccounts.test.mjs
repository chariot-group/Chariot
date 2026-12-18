import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Mirrors src/lib/acquiredAccounts.ts for node:test without a TS runner.
// @see FR-admin-business-kpis (Acquired Accounts Drill-Down)
function mergeAccountsActivity(accounts, session, payment) {
  const sessionByUser = new Map((session ?? []).map((row) => [row.userId, row]));
  const paymentByUser = new Map((payment ?? []).map((row) => [row.userId, row]));
  return accounts.map((account) => {
    const sessionRow = sessionByUser.get(account.keycloakId);
    const paymentRow = paymentByUser.get(account.keycloakId);
    return {
      ...account,
      launchedTables: session ? (sessionRow?.launchedTables ?? 0) : null,
      purchases: payment ? (paymentRow?.purchases ?? 0) : null,
      totalSpentCents: payment ? (paymentRow?.totalSpentCents ?? 0) : null,
    };
  });
}

function identityFallbackLabel(identity) {
  if (identity === "deleted") return "Compte supprimé";
  if (identity === "unavailable") return "Identité indisponible";
  return null;
}

function totalPages(total, limit) {
  if (limit <= 0 || total <= 0) return 1;
  return Math.ceil(total / limit);
}

function accountsCountLabel(total, deletedCount, includeDeleted) {
  const base = `${total} compte${total > 1 ? "s" : ""} créé${total > 1 ? "s" : ""}`;
  if (includeDeleted || !deletedCount) return base;
  return `${base} (${deletedCount} supprimé${deletedCount > 1 ? "s" : ""} masqué${deletedCount > 1 ? "s" : ""})`;
}

function userPaymentsHref(keycloakId) {
  return `/payments?userId=${encodeURIComponent(keycloakId)}`;
}

function paymentsUserFilterFromQuery(value) {
  return value?.trim() ?? "";
}

function sortValue(row, key) {
  if (key === "createdAt" || key === "lastSeenAt") {
    const value = row[key];
    if (!value) return null;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
  }
  const value = row[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function sortAccounts(rows, sort) {
  const created = (row) => sortValue(row, "createdAt") ?? 0;
  return [...rows].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) {
      return sort.dir === "asc" ? va - vb : vb - va;
    }
    return created(b) - created(a);
  });
}

function nextAccountSort(current, key) {
  if (current.key !== key) return { key, dir: "desc" };
  return { key, dir: current.dir === "desc" ? "asc" : "desc" };
}

function paginate(rows, page, size) {
  const start = (Math.max(1, page) - 1) * size;
  return rows.slice(start, start + size);
}

function chunk(items, size) {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

const account = (keycloakId, identity = "ok") => ({ keycloakId, identity, balance: 1 });

describe("FR-admin-business-kpis — acquired accounts helpers", () => {
  it("nominal: joins session and payment activity by user", () => {
    const rows = mergeAccountsActivity(
      [account("u1"), account("u2")],
      [{ userId: "u1", launchedTables: 3 }],
      [{ userId: "u2", purchases: 2, totalSpentCents: 1500 }],
    );
    assert.deepEqual(
      rows.map((r) => [r.launchedTables, r.purchases, r.totalSpentCents]),
      [
        [3, 0, 0],
        [0, 2, 1500],
      ],
    );
  });

  it("edge: page count is at least 1 and rounds up", () => {
    assert.equal(totalPages(0, 25), 1);
    assert.equal(totalPages(26, 25), 2);
  });

  it("edge: deleted and unavailable identities get a label", () => {
    assert.equal(identityFallbackLabel("deleted"), "Compte supprimé");
    assert.equal(identityFallbackLabel("unavailable"), "Identité indisponible");
    assert.equal(identityFallbackLabel("ok"), null);
  });

  it("failure: a failed domain leaves only its columns null", () => {
    const [row] = mergeAccountsActivity([account("u1")], null, [
      { userId: "u1", purchases: 1, totalSpentCents: 500 },
    ]);
    assert.equal(row.launchedTables, null);
    assert.equal(row.purchases, 1);
  });

  it("nominal: count label states hidden deleted accounts", () => {
    assert.equal(accountsCountLabel(12, 3, false), "12 comptes créés (3 supprimés masqués)");
    assert.equal(accountsCountLabel(1, 1, false), "1 compte créé (1 supprimé masqué)");
  });

  it("edge: count label omits the hint when deleted are shown, none exist or unknown", () => {
    assert.equal(accountsCountLabel(15, 3, true), "15 comptes créés");
    assert.equal(accountsCountLabel(0, 0, false), "0 compte créé");
    assert.equal(accountsCountLabel(4, null, false), "4 comptes créés");
  });

  it("nominal: purchases link targets the payments page filtered on the user", () => {
    assert.equal(
      userPaymentsHref("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
      "/payments?userId=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    );
    assert.equal(paymentsUserFilterFromQuery(" u1 "), "u1");
  });

  it("edge: missing userId query leaves the payments filter empty", () => {
    assert.equal(paymentsUserFilterFromQuery(null), "");
    assert.equal(paymentsUserFilterFromQuery(undefined), "");
  });

  it("failure: special characters in the user id are encoded", () => {
    assert.equal(userPaymentsHref("a&b=c"), "/payments?userId=a%26b%3Dc");
  });

  it("nominal: sorts the whole list by purchases descending then ascending", () => {
    const rows = [
      { keycloakId: "a", createdAt: "2026-09-01T00:00:00Z", totalSpentCents: 500 },
      { keycloakId: "b", createdAt: "2026-09-02T00:00:00Z", totalSpentCents: 1500 },
      { keycloakId: "c", createdAt: "2026-09-03T00:00:00Z", totalSpentCents: 0 },
    ];
    let sort = nextAccountSort({ key: "createdAt", dir: "desc" }, "totalSpentCents");
    assert.deepEqual(sortAccounts(rows, sort).map((r) => r.keycloakId), ["b", "a", "c"]);
    sort = nextAccountSort(sort, "totalSpentCents");
    assert.deepEqual(sortAccounts(rows, sort).map((r) => r.keycloakId), ["c", "a", "b"]);
  });

  it("edge: empty values stay last in both directions and ties keep newest creation first", () => {
    const rows = [
      { keycloakId: "old", createdAt: "2026-09-01T00:00:00Z", lastSeenAt: "2026-09-05T00:00:00Z" },
      { keycloakId: "none", createdAt: "2026-09-04T00:00:00Z", lastSeenAt: null },
      { keycloakId: "new", createdAt: "2026-09-02T00:00:00Z", lastSeenAt: "2026-09-05T00:00:00Z" },
    ];
    for (const dir of ["asc", "desc"]) {
      assert.deepEqual(sortAccounts(rows, { key: "lastSeenAt", dir }).map((r) => r.keycloakId), ["new", "old", "none"]);
    }
  });

  it("edge: pagination and batching split the full list", () => {
    const items = Array.from({ length: 2501 }, (_, i) => i);
    assert.deepEqual(chunk(items, 1000).map((c) => c.length), [1000, 1000, 501]);
    assert.deepEqual(paginate(items, 3, 25), items.slice(50, 75));
    assert.deepEqual(chunk([], 1000), []);
  });

  it("failure: rows whose payment data failed (null) sort last", () => {
    const rows = [
      { keycloakId: "x", createdAt: "2026-09-01T00:00:00Z", totalSpentCents: null },
      { keycloakId: "y", createdAt: "2026-09-01T00:00:00Z", totalSpentCents: 0 },
    ];
    assert.deepEqual(sortAccounts(rows, { key: "totalSpentCents", dir: "asc" }).map((r) => r.keycloakId), ["y", "x"]);
  });

  it("nominal: creation date toggles from the default newest-first to oldest-first", () => {
    const rows = [
      { keycloakId: "a", createdAt: "2026-09-01T00:00:00Z" },
      { keycloakId: "b", createdAt: "2026-09-03T00:00:00Z" },
    ];
    const sort = nextAccountSort({ key: "createdAt", dir: "desc" }, "createdAt");
    assert.deepEqual(sort, { key: "createdAt", dir: "asc" });
    assert.deepEqual(sortAccounts(rows, sort).map((r) => r.keycloakId), ["a", "b"]);
  });
});
