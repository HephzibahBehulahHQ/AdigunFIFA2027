import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  validateSourcePool,
  createSourceSeason,
} from "../src/ucl/source-season.js";
import { pendingPlayerFixture } from "../src/ucl/match-bridge.js";
import { exportSeason, importSeason } from "../src/ucl/store.js";
const pool = JSON.parse(
  readFileSync(
    new URL("../public/football/ucl/2026-27.json", import.meta.url),
    "utf8",
  ),
);
test("source pool preserves 36 actual clubs, four pots and 144 unplayed published fixtures", () => {
  validateSourcePool(pool);
  assert.equal(pool.teams.length, 36);
  assert.equal(pool.fixtures.length, 144);
  for (const pot of [1, 2, 3, 4])
    assert.equal(pool.teams.filter((t) => t.pot === pot).length, 9);
  assert.equal(pool.teams.find((t) => t.id === "359").name, "Arsenal");
  assert.equal(pool.teams.find((t) => t.id === "2572").coefficient, 0);
  assert.equal(pool.teams.find((t) => t.id === "2572").drawCoefficient, 19.989);
  assert.ok(
    pool.fixtures.every(
      (f) => !f.played && f.homeGoals === null && f.awayGoals === null,
    ),
  );
});
test("new campaign preserves the actual draw and recovers source provenance without sharing mutable fixtures", () => {
  const s = createSourceSeason(pool, "359", 12345);
  const f = pendingPlayerFixture(s);
  assert.ok([f.homeId, f.awayId].includes("359"));
  assert.equal(s.venue, "Estadio Metropolitano, Madrid");
  assert.deepEqual(s.fixtures, pool.fixtures);
  assert.notEqual(s.fixtures, pool.fixtures);
  assert.ok(s.table.every((row) => row.played === 0));
  const recovered = importSeason(exportSeason(s));
  assert.deepEqual(recovered.fixtures, pool.fixtures);
  assert.equal(recovered.sourcePool.drawUrl, pool.source.drawUrl);
});
test("new source campaigns reject fabricated participants, completed results and impossible dates", () => {
  for (const mutate of [
    (p) => (p.teams[0].id = "invented"),
    (p) => (p.fixtures[0].played = true),
    (p) => (p.fixtures[0].date = "2026-02-31"),
    (p) => (p.fixtures[0].homeGoals = 2),
  ]) {
    const invalid = structuredClone(pool);
    mutate(invalid);
    assert.throws(() => createSourceSeason(invalid, "359", 1));
  }
  assert.throws(() => createSourceSeason(pool, "not-a-club", 1));
});
