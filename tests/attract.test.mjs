import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  attractSelection,
  createAttractDirector,
} from "../football/src/attract.js";
import { Match } from "../football/src/match.js";
const fixture = (name) =>
  JSON.parse(
    readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8"),
  );
const selection = fixture("real-match.json");
test("the opening scene uses sourced squads without making data requests or modifying a saved campaign", async () => {
  const saved = { ...selection, ucl: { stage: "penalties" }, training: true };
  const actual = await attractSelection(
    { getItem: () => JSON.stringify(saved) },
    () => {
      throw Error("No request expected");
    },
  );
  assert.equal(actual.home.lineup[0].id, selection.home.lineup[0].id);
  assert.equal(actual.ucl, undefined);
  assert.equal(actual.training, undefined);
  assert.equal(saved.ucl.stage, "penalties");
});
test("a first visit obtains real teams and eligible actual squads from the API", async () => {
  const requests = [];
  const actual = await attractSelection(
    { getItem: () => null },
    async (path) => {
      const u = new URL(path, "https://example.test");
      requests.push(u);
      const file =
        u.searchParams.get("action") === "teams"
          ? "real-teams.json"
          : u.searchParams.get("team") === "359"
            ? "arsenal-roster.json"
            : "chelsea-roster.json";
      return { ok: true, json: async () => fixture(file) };
    },
  );
  assert.equal(requests.length, 3);
  assert.equal(actual.home.lineup.length, 11);
  assert.equal(actual.away.lineup.length, 11);
  assert.ok(actual.home.lineup.every((p) => p.id && p.name));
  assert.notEqual(actual.home.id, actual.away.id);
});
test("source failure never substitutes invented squads for the cinematic background", async () => {
  await assert.rejects(
    attractSelection({ getItem: () => null }, async () => ({
      ok: false,
      json: async () => ({ error: "Provider unavailable" }),
    })),
    /unavailable/,
  );
});
test("the opening director advances actual match physics, possession and shots without user input", () => {
  const match = new Match({ selection }),
    direct = createAttractDirector();
  const initial = match.players.map((p) => [p.x, p.z]);
  for (let frame = 0; frame < 1800; frame++) {
    if (match.phase === "halftime") match.startSecondHalf();
    match.tick(0.05, direct(match, frame * 0.05));
  }
  assert.ok(match.time > 0);
  assert.ok(
    match.players.some(
      (p, i) => Math.hypot(p.x - initial[i][0], p.z - initial[i][1]) > 1,
    ),
  );
  assert.ok(match.stats.passes + match.stats.shots > 0);
  assert.ok(match.frames.length > 10);
});
