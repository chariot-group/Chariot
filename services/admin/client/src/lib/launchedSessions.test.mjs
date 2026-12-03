import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Mirrors src/lib/launchedSessions.ts and isNavHrefActive (src/config/navigation.ts) for node:test without a TS runner.
// @see FR-admin-business-kpis (Launched Sessions Drill-Down)
function formatDuration(ms) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${String(minutes).padStart(2, "0")}`;
}

function userLabel(lookup, userId) {
  const entry = lookup?.users[userId];
  if (!entry) return userId;
  if (entry.status === "deleted") return "Compte supprimé";
  if (entry.status === "unavailable" || !entry.username) return userId;
  return entry.username;
}

function characterLabel(lookup, characterId) {
  if (!characterId) return "—";
  const entry = lookup?.characters[characterId];
  if (!entry) return characterId;
  if (entry.status === "deleted") return "Personnage supprimé";
  return entry.name ?? characterId;
}

function userSessionsHref(keycloakId) {
  return `/business/sessions?userId=${encodeURIComponent(keycloakId)}`;
}

function collectLookupIds(sessions, extraUserIds = []) {
  const userIds = new Set(extraUserIds);
  const characterIds = new Set();
  const campaignIds = new Set();
  for (const session of sessions) {
    userIds.add(session.creatorUserId);
    campaignIds.add(session.campaignId);
    for (const member of session.members ?? []) {
      userIds.add(member.userId);
      if (member.characterId) characterIds.add(member.characterId);
      if (member.launchCharacterId) characterIds.add(member.launchCharacterId);
    }
  }
  return { userIds: [...userIds], characterIds: [...characterIds], campaignIds: [...campaignIds] };
}

function sessionSortValue(row, key) {
  if (key === "launchedAt") return new Date(row.launchedAt).getTime() || 0;
  return row[key];
}

function sortSessions(rows, sort) {
  const launched = (row) => sessionSortValue(row, "launchedAt");
  return [...rows].sort((a, b) => {
    const va = sessionSortValue(a, sort.key);
    const vb = sessionSortValue(b, sort.key);
    if (va !== vb) return sort.dir === "asc" ? va - vb : vb - va;
    return launched(b) - launched(a);
  });
}

function isNavHrefActive(href, pathname) {
  if (href === "/" || href === "/business") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const lookup = {
  users: {
    u1: { status: "ok", username: "aragorn" },
    u2: { status: "deleted", username: null },
    u3: { status: "unavailable", username: null },
  },
  characters: { c1: { status: "ok", name: "Elda Vorn" }, c2: { status: "deleted", name: "Old" } },
  campaigns: {},
};

describe("FR-admin-business-kpis — launched sessions helpers", () => {
  it("nominal: formats durations in hours and minutes", () => {
    assert.equal(formatDuration(3.5 * 3600000), "3 h 30");
    assert.equal(formatDuration(8 * 3600000), "8 h 00");
    assert.equal(formatDuration(45 * 60000), "45 min");
  });

  it("nominal: resolves pseudo and character names", () => {
    assert.equal(userLabel(lookup, "u1"), "aragorn");
    assert.equal(characterLabel(lookup, "c1"), "Elda Vorn");
    assert.equal(userSessionsHref("a b"), "/business/sessions?userId=a%20b");
  });

  it("edge: deleted or unresolved entries never render empty", () => {
    assert.equal(userLabel(lookup, "u2"), "Compte supprimé");
    assert.equal(userLabel(lookup, "u3"), "u3");
    assert.equal(userLabel(null, "u9"), "u9");
    assert.equal(characterLabel(lookup, "c2"), "Personnage supprimé");
    assert.equal(characterLabel(lookup, null), "—");
    assert.equal(formatDuration(-5), "0 min");
  });

  it("nominal: collects unique IDs including launch characters and the filtered user", () => {
    const ids = collectLookupIds(
      [
        {
          creatorUserId: "gm",
          campaignId: "camp",
          members: [
            { userId: "gm", characterId: null, launchCharacterId: null },
            { userId: "p1", characterId: "c2", launchCharacterId: "c1" },
          ],
        },
        { creatorUserId: "gm", campaignId: "camp" },
      ],
      ["p9"],
    );
    assert.deepEqual(ids.userIds.sort(), ["gm", "p1", "p9"]);
    assert.deepEqual(ids.characterIds.sort(), ["c1", "c2"]);
    assert.deepEqual(ids.campaignIds, ["camp"]);
  });

  it("edge: sorting by duration keeps the most recent launch first on ties", () => {
    const rows = [
      { id: "a", launchedAt: "2026-11-01T10:00:00Z", durationMs: 100, participantCount: 2 },
      { id: "b", launchedAt: "2026-11-03T10:00:00Z", durationMs: 100, participantCount: 3 },
      { id: "c", launchedAt: "2026-11-02T10:00:00Z", durationMs: 500, participantCount: 1 },
    ];
    assert.deepEqual(sortSessions(rows, { key: "durationMs", dir: "desc" }).map((r) => r.id), ["c", "b", "a"]);
    assert.deepEqual(sortSessions(rows, { key: "launchedAt", dir: "asc" }).map((r) => r.id), ["a", "c", "b"]);
  });

  it("failure: sidebar `Session` KPI link is not active on the `Sessions` list", () => {
    assert.equal(isNavHrefActive("/business/session", "/business/sessions"), false);
    assert.equal(isNavHrefActive("/business/sessions", "/business/sessions/abc"), true);
    assert.equal(isNavHrefActive("/business", "/business/sessions"), false);
  });
});
