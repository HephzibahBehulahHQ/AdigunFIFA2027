import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  normalizeCompetitions,
  normalizeRoster,
  chooseLineup,
  validateSelection,
  createFootballProvider,
} from "../server/football-provider.mjs";
import { createApp } from "../server/index.mjs";
import { Match } from "../football/src/match.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
  readActiveMatch,
} from "../football/src/saves.js";
const read = (name) =>
  JSON.parse(readFileSync(new URL("./fixtures/" + name, import.meta.url)));
const selection = read("real-match.json"),
  arsenal = read("arsenal-roster.json");
test("current-source Arsenal XI uses named players, roles and real shirt numbers", () => {
  const xi = chooseLineup(arsenal.data);
  assert.equal(xi.length, 11);
  assert.equal(xi[0].name, "David Raya");
  assert.equal(xi[0].number, 1);
  assert.equal(new Set(xi.map((p) => p.id)).size, 11);
  assert.equal(xi.filter((p) => p.role === "DEF").length, 4);
  assert.ok(xi.every((p) => !("rating" in p) && !("skin" in p)));
});
test("incomplete squads do not generate replacement players", () =>
  assert.throws(
    () =>
      chooseLineup({
        ...arsenal.data,
        players: arsenal.data.players.slice(0, 3),
      }),
    /lacks/,
  ));
test("unknown formations are rejected rather than fabricated", () =>
  assert.throws(() => chooseLineup(arsenal.data, "2-2-2"), /formation/));
test("catalogue retains source competitions, including a non-fifa identifier", () => {
  const data = normalizeCompetitions({
    leagues: [
      { slug: "eng.1", name: "English Premier League", id: 23 },
      { slug: "nonfifa", name: "Non-FIFA International", id: 7 },
    ],
  });
  assert.equal(data.length, 3);
  assert.ok(data.some((c) => c.id === "nga.1"));
  assert.equal(data[0].name, "English Premier League");
});
test("roster for a different club is refused", () =>
  assert.throws(
    () =>
      normalizeRoster({ team: { id: "363" }, athletes: [] }, "359", "eng.1"),
    /does not match/,
  ));
test("missing shirts and unknown positions stay unknown", () => {
  const r = normalizeRoster(
    {
      team: { id: "359" },
      athletes: [
        {
          id: "123",
          displayName: "Actual source record",
          position: { abbreviation: "UNKNOWN" },
        },
      ],
    },
    "359",
    "eng.1",
  );
  assert.equal(r.players[0].number, null);
  assert.equal(r.players[0].role, null);
  assert.equal(r.players[0].nationality, "");
});
for (const change of [
  (s) => (s.away.id = s.home.id),
  (s) => (s.home.lineup[1].id = s.home.lineup[0].id),
  (s) => (s.home.lineup[1].number = s.home.lineup[0].number),
  (s) => (s.home.lineup[0].role = "DEF"),
  (s) => (s.retrievedAt = "unknown"),
])
  test("invalid real match selection is rejected: " + change.toString(), () => {
    const bad = structuredClone(selection);
    change(bad);
    assert.throws(() => validateSelection(bad));
  });
test("actual selected identities drive all 22 game entities", () => {
  const m = new Match({ selection });
  assert.equal(m.players.length, 22);
  for (const team of [0, 1])
    for (let i = 0; i < 11; i++) {
      const source = [selection.home, selection.away][team].lineup[i],
        p = m.players[team * 11 + i];
      assert.equal(p.name, source.name);
      assert.equal(p.number, source.number);
      assert.equal(p.externalId, source.id);
    }
  assert.equal(m.teams[0].name, "Arsenal");
  assert.equal(m.teams[1].name, "Chelsea");
});
test("saved real match resumes its actual clock, score, position and identity", () => {
  const m = new Match({ selection });
  for (let i = 0; i < 20; i++) m.tick(0.02, { x: 1, z: 0.2 });
  m.score = [2, 1];
  const save = captureMatch(m);
  const restored = restoreMatch(
    new Match({ selection }),
    JSON.parse(JSON.stringify(save)),
  );
  assert.deepEqual(restored.score, [2, 1]);
  assert.equal(restored.time, m.time);
  assert.deepEqual(restored.ball, m.ball);
  assert.equal(restored.players[9].x, m.players[9].x);
  assert.equal(restored.players[9].name, m.players[9].name);
});
for (const mutate of [
  (s) => (s.players[1].x = Infinity),
  (s) => (s.ball.owner = 24),
  (s) => (s.time = -1),
  (s) => (s.score = [-1, 2]),
  (s) => (s.phase = "finished"),
])
  test("corrupt continuation is rejected: " + mutate.toString(), () => {
    const s = captureMatch(new Match({ selection }));
    mutate(s);
    assert.throws(() => validateMatchSave(s));
  });
test("a finished match does not create a false Continue entry", () => {
  const m = new Match({ selection });
  m.phase = "finished";
  assert.equal(captureMatch(m), null);
  assert.equal(readActiveMatch({ getItem: () => "{invalid" }), null);
});
test("provider cache reuses the actual response without adding fictional clubs", async () => {
  let calls = 0;
  const api = createFootballProvider(async () => {
    calls++;
    return new Response(
      JSON.stringify({
        sports: [
          {
            leagues: [
              {
                teams: [
                  {
                    team: {
                      id: "359",
                      displayName: "Arsenal",
                      abbreviation: "ARS",
                      color: "ef0107",
                    },
                  },
                ],
              },
            ],
          },
        ],
      }),
    );
  });
  const one = await api.read("teams", { league: "eng.1" }),
    two = await api.read("teams", { league: "eng.1" });
  assert.equal(calls, 1);
  assert.deepEqual(one.data, two.data);
  assert.equal(one.data.length, 1);
  assert.equal(one.data[0].color, "#ef0107");
  assert.ok(one.retrievedAt);
});
test("API blocks arbitrary external hosts, path injection and unknown actions", async () => {
  let calls = 0;
  const api = createFootballProvider(async () => {
    calls++;
    throw Error("must not fetch");
  });
  await assert.rejects(api.read("teams", { league: "../../private" }));
  await assert.rejects(
    api.read("roster", { league: "eng.1", team: "../admin" }),
  );
  await assert.rejects(api.read("other", { league: "eng.1" }));
  assert.equal(calls, 0);
});
test("full-stack server exposes data and built files, not project source", async () => {
  const dir = mkdtempSync(join(tmpdir(), "adigun-test-"));
  writeFileSync(join(dir, "index.html"), "<h1>ADIGUNFIFA2027</h1>");
  const server = createApp({
    dist: dir,
    provider: {
      read: async () => ({
        source: "Verified test fixture",
        data: [],
        retrievedAt: new Date().toISOString(),
      }),
    },
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const root = "http://127.0.0.1:" + server.address().port;
  try {
    const api = await fetch(root + "/api/football?action=competitions");
    assert.equal(api.status, 200);
    assert.equal((await api.json()).source, "Verified test fixture");
    assert.equal(
      (await fetch(root + "/api/football", { method: "POST" })).status,
      405,
    );
    assert.equal((await fetch(root + "/package.json")).status, 404);
    assert.equal((await fetch(root + "/")).status, 200);
  } finally {
    await new Promise((r) => server.close(r));
    rmSync(dir, { recursive: true });
  }
});
test("changing formation actually changes the pitch role lines", () => {
  const s = structuredClone(selection);
  s.home.lineup = chooseLineup(arsenal.data, "4-4-2");
  const m = new Match({ selection: s });
  const midfield = m.players.filter((p) => p.team === 0 && p.role === "MID");
  assert.equal(midfield.length, 4);
  assert.ok(midfield.every((p) => p.homeX === -18));
  assert.equal(
    m.players.filter((p) => p.team === 0 && p.role === "FWD").length,
    2,
  );
});
test("continuation retains a manually selected player away from possession", () => {
  const m = new Match({ selection });
  m.action("switch");
  const controlled = m.controlled;
  const data = captureMatch(m);
  const restored = restoreMatch(new Match({ selection }), data);
  assert.equal(restored.controlled, controlled);
  restored.tick(0.02);
  assert.equal(restored.controlled, controlled);
});
