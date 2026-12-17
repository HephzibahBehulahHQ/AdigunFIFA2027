import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizeStandings,
  createFootballProvider,
} from "../server/football-provider.mjs";
const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/epl-standings.json", import.meta.url)),
);
test("published EPL table retains all source teams, points and qualification notes", () => {
  const table = normalizeStandings(fixture.raw);
  assert.equal(table.groups.length, 1);
  assert.equal(table.groups[0].rows.length, 20);
  const arsenal = table.groups[0].rows[0];
  assert.equal(arsenal.name, "Arsenal");
  assert.equal(arsenal.points, 34);
  assert.equal(arsenal.played, 15);
  assert.equal(arsenal.goalDifference, 13);
  assert.equal(arsenal.note, "Champions League");
  assert.equal(table.season, fixture.raw.season.displayName);
});
test("missing standings statistics stay unknown and deducted points are not recalculated", () => {
  const raw = structuredClone(fixture.raw);
  const e = raw.children[0].standings.entries[0];
  e.stats = [
    { name: "points", value: -2 },
    { name: "deductions", value: 5 },
    { name: "wins", value: "10" },
  ];
  const row = normalizeStandings(raw).groups[0].rows[0];
  assert.equal(row.points, -2);
  assert.equal(row.deductions, 5);
  assert.equal(row.played, null);
  assert.equal(row.won, null);
});
test("nested competition groups keep separate tables and reject duplicates within a group", () => {
  const group = structuredClone(fixture.raw.children[0]);
  const second = structuredClone(group);
  second.id = "second";
  const table = normalizeStandings({
    children: [{ children: [group, second] }],
  });
  assert.equal(table.groups.length, 2);
  group.standings.entries.push(group.standings.entries[0]);
  assert.throws(() => normalizeStandings(group), /Duplicate/);
});
test("absent cup standings report unavailable instead of inventing a league", () => {
  assert.throws(
    () => normalizeStandings({ children: [] }),
    /No published standings/,
  );
});
test("standings use the provider's actual v2 endpoint, retain retrieval time and cache it", async () => {
  let calls = 0;
  const api = createFootballProvider(async (url) => {
    calls++;
    assert.equal(url, fixture.sourceUrl);
    return new Response(JSON.stringify(fixture.raw));
  });
  const first = await api.read("standings", { league: "eng.1" });
  const again = await api.read("standings", { league: "eng.1" });
  assert.equal(calls, 1);
  assert.equal(first.retrievedAt, again.retrievedAt);
  assert.equal(first.data.groups[0].rows.length, 20);
  await assert.rejects(
    api.read("standings", { league: "../private" }),
    /Invalid/,
  );
  assert.equal(calls, 1);
});
