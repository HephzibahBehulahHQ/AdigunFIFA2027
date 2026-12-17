import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Match } from "../football/src/match.js";
import {
  chooseMatchSquad,
  validateSelection,
} from "../server/football-provider.mjs";
import { substitutionState } from "../football/src/substitutions.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
const read = (name) =>
  JSON.parse(readFileSync(new URL("./fixtures/" + name, import.meta.url)));
function selection(controlledTeam = 0) {
  const s = read("real-match.json");
  s.home = { ...s.home, ...chooseMatchSquad(read("arsenal-roster.json").data) };
  s.away = { ...s.away, ...chooseMatchSquad(read("chelsea-roster.json").data) };
  s.controlledTeam = controlledTeam;
  return s;
}
function change(m, slot = 1, team = m.userTeam) {
  const state = substitutionState(m.selection, m.substitutions),
    outgoing = m.players[team * 11 + slot];
  const incoming = state.available[team].find(
    (p) => (p.role === "GK") === outgoing.gk,
  );
  return { slot, outId: outgoing.externalId, inId: incoming.id };
}
function stoppage(m, time = 1) {
  m.time = time;
  m.phase = "restart";
  m.restart = { label: "FREE KICK", team: m.userTeam, x: 0, z: 0 };
}
test("bench selection retains only numbered sourced players with unique identities and shirts", () => {
  const s = selection(),
    roster = read("arsenal-roster.json").data;
  assert.ok(s.home.bench.length > 5);
  assert.ok(s.home.bench.length <= 15);
  for (const p of s.home.bench)
    assert.deepEqual(
      p,
      roster.players.find((x) => x.id === p.id),
    );
  assert.equal(
    new Set([...s.home.lineup, ...s.home.bench].map((p) => p.number)).size,
    11 + s.home.bench.length,
  );
  validateSelection(s);
});
test("old eleven-player selections have an empty bench without invented replacements", () => {
  const s = read("real-match.json");
  assert.equal(substitutionState(s).available[0].length, 0);
  const m = new Match({ selection: s });
  stoppage(m);
  assert.throws(
    () =>
      m.substitute([{ slot: 1, outId: m.players[1].externalId, inId: "999" }]),
    /unused sourced/,
  );
});
test("a real substitute takes the existing entity slot, source name, shirt and fresh stamina", () => {
  const m = new Match({ selection: selection() });
  stoppage(m);
  const p = m.players[1],
    pose = [p.x, p.z, p.homeX, p.homeZ, p.role];
  p.stamina = 0.2;
  const c = change(m),
    source = m.selection.home.bench.find((p) => p.id === c.inId);
  m.substitute([c]);
  assert.equal(m.players.length, 22);
  assert.equal(p.externalId, source.id);
  assert.equal(p.name, source.name);
  assert.equal(p.number, source.number);
  assert.equal(p.stamina, 1);
  assert.deepEqual([p.x, p.z, p.homeX, p.homeZ, p.role], pose);
  assert.equal(m.selection.home.lineup[1].id, c.outId);
});
test("playing and finished matches reject changes atomically", () => {
  const m = new Match({ selection: selection() });
  const original = m.players[1].externalId;
  for (const phase of ["playing", "finished"]) {
    m.phase = phase;
    assert.throws(() => m.substitute([change(m)]), /stoppage/);
  }
  assert.equal(m.players[1].externalId, original);
  assert.equal(m.substitutions.length, 0);
});
test("multiple changes at one stoppage share one window and five is the total allowance", () => {
  const m = new Match({ selection: selection() });
  stoppage(m);
  for (let slot = 1; slot <= 5; slot++) m.substitute([change(m, slot)]);
  const state = substitutionState(m.selection, m.substitutions);
  assert.deepEqual(state.counts, [5, 0]);
  assert.deepEqual(state.windows, [1, 0]);
  assert.throws(() => m.substitute([change(m, 6)]), /allowance/);
  assert.equal(m.substitutions.length, 5);
});
test("three distinct stoppage windows prohibit a fourth before five players are used", () => {
  const m = new Match({ selection: selection() });
  for (let slot = 1; slot <= 3; slot++) {
    stoppage(m, slot);
    m.substitute([change(m, slot)]);
  }
  stoppage(m, 4);
  assert.throws(() => m.substitute([change(m, 4)]), /allowance/);
  assert.equal(substitutionState(m.selection, m.substitutions).counts[0], 3);
});
test("halftime changes consume players but no stoppage window", () => {
  const m = new Match({ selection: selection() });
  m.time = 89.99;
  m.tick(0.02);
  assert.equal(m.phase, "halftime");
  m.substitute([change(m)]);
  assert.deepEqual(
    substitutionState(m.selection, m.substitutions).windows,
    [0, 0],
  );
  m.startSecondHalf();
  assert.equal(m.players[1].externalId, m.substitutions[0].changes[0].inId);
});
test("goalkeeper substitution requires another sourced goalkeeper", () => {
  const m = new Match({ selection: selection() });
  stoppage(m);
  const outfield = m.selection.home.bench.find((p) => p.role !== "GK");
  assert.throws(
    () =>
      m.substitute([
        { slot: 0, outId: m.players[0].externalId, inId: outfield.id },
      ]),
    /unused sourced/,
  );
  m.substitute([change(m, 0)]);
  assert.equal(m.players[0].gk, true);
  assert.equal(m.players[0].role, "GK");
});
test("a withdrawn entrant cannot return and a batch with duplicate slots is atomic", () => {
  const m = new Match({ selection: selection() });
  stoppage(m);
  const first = change(m);
  m.substitute([first]);
  m.substitute([change(m)]);
  assert.throws(
    () =>
      m.substitute([
        { slot: 1, outId: m.players[1].externalId, inId: first.inId },
      ]),
    /unused sourced/,
  );
  const before = JSON.stringify(m.substitutions),
    c = change(m, 2);
  assert.throws(() => m.substitute([c, c]), /slot/);
  assert.equal(JSON.stringify(m.substitutions), before);
});
test("away-side substitution changes only the actual controlled team", () => {
  const m = new Match({ selection: selection(1) });
  stoppage(m);
  const home = m.players[1].externalId,
    c = change(m);
  m.substitute([c]);
  assert.equal(m.players[12].externalId, c.inId);
  assert.equal(m.players[1].externalId, home);
  assert.deepEqual(
    substitutionState(m.selection, m.substitutions).counts,
    [0, 1],
  );
});
test("saved substitution history restores actual source identities, fatigue, allowances and bench", () => {
  const m = new Match({ selection: selection() });
  stoppage(m);
  const c = change(m);
  m.substitute([c]);
  m.players[1].stamina = 0.73;
  const save = JSON.parse(JSON.stringify(captureMatch(m))),
    restored = restoreMatch(new Match({ selection: m.selection }), save);
  assert.equal(restored.players[1].externalId, c.inId);
  assert.equal(restored.players[1].name, m.players[1].name);
  assert.equal(restored.players[1].stamina, 0.73);
  assert.deepEqual(restored.substitutions, m.substitutions);
  assert.ok(
    !substitutionState(
      restored.selection,
      restored.substitutions,
    ).available[0].some((p) => p.id === c.inId),
  );
});
for (const mutate of [
  (s) => (s.substitutions = null),
  (s) => (s.substitutions[0].time = -0.5),
  (s) => (s.substitutions[0].time = s.time + 1),
  (s) => (s.substitutions[0].half = 2),
  (s) => (s.substitutions[0].changes[0].inId = "999999"),
  (s) => (s.substitutions[0].changes[0].outId = "999999"),
])
  test(
    "forged or malformed saved changes are rejected: " + mutate.toString(),
    () => {
      const m = new Match({ selection: selection() });
      stoppage(m);
      m.substitute([change(m)]);
      const save = JSON.parse(JSON.stringify(captureMatch(m)));
      mutate(save);
      assert.throws(() => validateMatchSave(save));
    },
  );
test("extra time and shootouts cannot reset regulation substitution allowances", () => {
  for (const stage of ["extra-time", "penalties"]) {
    const s = selection();
    s.ucl = { stage };
    const m = new Match({ selection: s });
    stoppage(m);
    assert.throws(() => m.substitute([change(m)]), /continuity/);
  }
});
test("replay frames keep source identity from the recorded moment across a later change", () => {
  const m = new Match({ selection: selection() });
  m.tick(0.02);
  const old = m.frames.at(-1).players[1],
    previous = old.externalId;
  stoppage(m);
  const c = change(m);
  m.substitute([c]);
  m.phase = "playing";
  m.tick(0.02);
  assert.equal(old.externalId, previous);
  assert.equal(m.frames.at(-1).players[1].externalId, c.inId);
  assert.notEqual(old.number, m.frames.at(-1).players[1].number);
});
for (const mutate of [
  (s) => (s.home.bench[0] = s.home.lineup[0]),
  (s) => (s.home.bench[0].number = s.home.lineup[0].number),
  (s) => (s.home.bench = Array(16).fill(s.home.bench[0])),
  (s) => (s.home.bench[0].role = "UNKNOWN"),
])
  test(
    "invalid source benches cannot enter a match: " + mutate.toString(),
    () => {
      const s = selection();
      mutate(s);
      assert.throws(() => validateSelection(s));
    },
  );
