import { test } from "node:test";
import assert from "node:assert/strict";
import {
  exportSeason,
  importSeason,
  openSeasonStore,
} from "../src/ucl/store.js";
import { createSeason } from "../src/ucl/core.js";
const pool = Array.from({ length: 36 }, (_, i) => ({
  id: String(i + 1),
  name: `Storage test club ${i + 1}`,
  country: `Test association ${i % 9}`,
  pot: Math.floor(i / 9) + 1,
}));
const state = () =>
  createSeason(pool, {
    userTeamId: "1",
    season: "Test season",
    venue: "Test venue",
  });
test("season exports recover exactly and reject corrupt or foreign files", () => {
  const season = state();
  assert.deepEqual(importSeason(exportSeason(season)), season);
  assert.throws(() => importSeason('{"product":"Other"}'), /Unsupported/);
  assert.throws(() => importSeason("x".repeat(2000001)), /too large/);
  const corrupt = JSON.parse(exportSeason(season));
  corrupt.season.table[0].points++;
  assert.throws(() => importSeason(JSON.stringify(corrupt)), /table disagrees/);
});
test("unavailable browser storage reports failure without claiming a save", async () => {
  await assert.rejects(openSeasonStore(null), /unavailable/);
});
