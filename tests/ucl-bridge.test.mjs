import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSeason, simulateMatchday } from "../src/ucl/core.js";
import {
  pendingPlayerFixture,
  prepareSeasonMatch,
  applySeasonMatch,
} from "../src/ucl/match-bridge.js";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8"),
  );
function season() {
  return createSeason(
    Array.from({ length: 36 }, (_, i) => ({
      id: String(i + 1),
      name: `Bridge test club ${i + 1}`,
      country: `Test association ${i % 9}`,
      pot: Math.floor(i / 9) + 1,
    })),
    { userTeamId: "1", season: "Test season", venue: "Test venue" },
  );
}
function ticket(s) {
  const f = pendingPlayerFixture(s);
  return {
    seasonId: s.id,
    revision: s.revision,
    fixtureId: f.id,
    homeId: f.homeId,
    awayId: f.awayId,
  };
}
test("native full-time scores update the open player fixture with gameplay provenance", () => {
  const s = season(),
    t = ticket(s),
    n = applySeasonMatch(s, t, { home: 2, away: 1 });
  assert.equal(n.fixtures.find((f) => f.id === t.fixtureId).source, "gameplay");
  assert.equal(n.table.find((r) => r.teamId === t.homeId).points, 3);
  assert.equal(s.fixtures.find((f) => f.id === t.fixtureId).played, false);
});
test("duplicate, changed-club and stale full-time results cannot overwrite UEFA progress", () => {
  const s = season(),
    t = ticket(s),
    n = applySeasonMatch(s, t, { home: 0, away: 1 });
  assert.throws(
    () => applySeasonMatch(n, t, { home: 7, away: 0 }),
    /changed|completed/,
  );
  assert.throws(
    () =>
      applySeasonMatch(s, { ...t, awayId: "unknown" }, { home: 1, away: 0 }),
    /changed/,
  );
  assert.throws(
    () => applySeasonMatch(simulateMatchday(s), t, { home: 1, away: 0 }),
    /changed/,
  );
});
test("invalid native scores are rejected rather than recorded", () => {
  const s = season();
  assert.throws(
    () => applySeasonMatch(s, ticket(s), { home: -1, away: 0 }),
    /Invalid game result/,
  );
});
test("playing the selected club after simulating other fixtures advances one matchday", () => {
  const s = simulateMatchday(season());
  const n = applySeasonMatch(s, ticket(s), { home: 2, away: 2 });
  assert.equal(n.currentMatchday, 2);
  assert.equal(n.fixtures.filter((f) => f.played).length, 18);
});
test("launch refuses unverifiable club identities instead of creating replacement teams", async () => {
  await assert.rejects(
    prepareSeasonMatch(season(), async () => ({ data: [] })),
    /could not be verified/,
  );
});
test("launch builds sourced lineups and preserves exact saved fixture identity", async () => {
  const s = season(),
    f = pendingPlayerFixture(s),
    selection = read("real-match.json");
  const sourceTeams = [
    { ...selection.home, id: f.homeId },
    { ...selection.away, id: f.awayId },
  ];
  const data = async (action, params) =>
    action === "teams"
      ? {
          data: sourceTeams,
          retrievedAt: selection.retrievedAt,
          source: selection.source,
        }
      : {
          data: {
            ...read(
              params.team === f.homeId
                ? "arsenal-roster.json"
                : "chelsea-roster.json",
            ).data,
            teamId: params.team,
            league: "uefa.champions",
          },
        };
  const launch = await prepareSeasonMatch(s, data);
  assert.deepEqual(launch.ucl, ticket(s));
  assert.equal(launch.home.lineup.length, 11);
  assert.equal(launch.away.lineup.length, 11);
  assert.equal(launch.competition.id, "uefa.champions");
});
test("launch rejects a roster returned for a different competition", async () => {
  const s = season(),
    f = pendingPlayerFixture(s);
  const data = async (action) =>
    action === "teams"
      ? { data: [{ id: f.homeId }, { id: f.awayId }] }
      : { data: { teamId: f.homeId, league: "eng.1" } };
  await assert.rejects(prepareSeasonMatch(s, data), /roster does not match/);
});
