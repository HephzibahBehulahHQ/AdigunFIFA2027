import { test } from "node:test";
import assert from "node:assert/strict";
import { Match } from "../football/src/match.js";
import {
  freshSave,
  validateSave,
  shuffledPuzzle,
  loadSave,
} from "../src/state.js";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
test("11v11 original squads start with legitimate home possession", () => {
  const m = new Match();
  assert.equal(m.players.length, 22);
  assert.equal(new Set(m.players.map((p) => p.id)).size, 22);
  assert.equal(m.ball.owner, 9);
  assert.equal(m.players.filter((p) => p.gk).length, 2);
});
test("movement is normalized and sprint consumes recoverable stamina", () => {
  const a = new Match(),
    b = new Match();
  a.tick(0.05, { x: 1 });
  b.tick(0.05, { x: 1, z: 1 });
  assert.ok(
    Math.abs(
      Math.hypot(a.players[9].x + 1, a.players[9].z) -
        Math.hypot(b.players[9].x + 1, b.players[9].z),
    ) < 0.001,
  );
  const before = a.players[9].stamina;
  a.tick(0.05, { x: 1, sprint: true });
  assert.ok(a.players[9].stamina < before);
  a.tick(0.05, {});
  assert.ok(a.players[9].stamina > before - 0.008);
});
for (const type of ["pass", "through", "lob", "shoot"])
  test(type + " produces a real free moving ball", () => {
    const m = new Match();
    m.action(type, 0.9, true);
    assert.equal(m.ball.owner, null);
    if (type === "shoot" || type === "through") assert.ok(m.ball.vx > 0);
    assert.ok(Math.hypot(m.ball.vx, m.ball.vz) > 0);
    const start = { x: m.ball.x, z: m.ball.z };
    m.tick(0.05, {});
    assert.ok(Math.hypot(m.ball.x - start.x, m.ball.z - start.z) > 0);
    assert.equal(m.stats[type === "shoot" ? "shots" : "passes"], 1);
  });
test("goals count once and restart for conceding side", () => {
  const m = new Match();
  Object.assign(m.ball, {
    owner: null,
    x: 53,
    z: 0,
    y: 0.3,
    vx: 4,
    cooldown: 1,
  });
  m.tick(0.01);
  assert.deepEqual(m.score, [1, 0]);
  assert.equal(m.phase, "goal");
  for (let i = 0; i < 80 && m.phase === "goal"; i++) m.tick(0.05);
  assert.equal(m.phase, "playing");
  assert.deepEqual(m.score, [1, 0]);
  assert.equal(m.ball.owner, 20);
});
test("a ball over the crossbar is not a goal", () => {
  const m = new Match();
  Object.assign(m.ball, {
    owner: null,
    x: 53,
    z: 0,
    y: 3,
    vx: 4,
    cooldown: 1,
    last: 0,
  });
  m.tick(0.01);
  assert.deepEqual(m.score, [0, 0]);
  assert.equal(m.restart.label, "GOAL KICK");
});
test("defender last touch creates corner and attacker last touch goal kick", () => {
  for (const [last, label, team] of [
    [1, "CORNER", 0],
    [0, "GOAL KICK", 1],
  ]) {
    const m = new Match();
    Object.assign(m.ball, {
      owner: null,
      x: 53,
      z: 12,
      y: 0.3,
      vx: 4,
      cooldown: 1,
      last,
    });
    m.tick(0.01);
    assert.equal(m.restart.label, label);
    assert.equal(m.restart.team, team);
  }
});
test("throw-in belongs to opposite last-touch side", () => {
  const m = new Match();
  Object.assign(m.ball, {
    owner: null,
    x: 20,
    z: 35,
    vz: 3,
    cooldown: 1,
    last: 0,
  });
  m.tick(0.01);
  assert.equal(m.restart.label, "THROW-IN");
  assert.equal(m.restart.team, 1);
});
test("goalkeeper can catch a low nearby ball", () => {
  const m = new Match();
  Object.assign(m.ball, { owner: null, x: 49, z: 0, y: 1, vx: 0, cooldown: 0 });
  m.tick(0.01);
  assert.equal(m.ball.owner, 11);
});
test("manual player switch selects another actual home player", () => {
  const m = new Match();
  m.action("switch");
  assert.notEqual(m.controlled, 9);
  assert.equal(m.players[m.controlled].team, 0);
});
test("full time emits once and freezes progression", () => {
  const m = new Match({ duration: 0.1 });
  m.tick(0.05);
  assert.equal(m.phase, "halftime");
  m.startSecondHalf();
  m.tick(0.05);
  assert.equal(m.phase, "finished");
  assert.equal(m.events[0].type, "fulltime");
  const time = m.time;
  m.tick(0.05);
  assert.equal(m.time, time);
});
test("training is not bounded by the match timer", () => {
  const m = new Match({ training: true, duration: 0.01 });
  m.tick(0.05);
  assert.equal(m.phase, "playing");
});
test("replay buffer stays bounded with all 22 player positions", () => {
  const m = new Match({ training: true });
  for (let i = 0; i < 500; i++) m.tick(0.016);
  assert.ok(m.frames.length <= 360);
  assert.equal(m.frames[0].players.length, 22);
  assert.ok(m.frames[0].ball);
});
test("new console contains no fabricated trophies, history or playtime", () => {
  const s = validateSave(freshSave());
  assert.deepEqual(s.trophies, []);
  assert.deepEqual(s.career, []);
  assert.deepEqual(s.minutes, {});
});
test("save round trip preserves actual preferences and history", () => {
  const s = freshSave();
  s.name = "Adigun";
  s.trophies = ["runner"];
  s.career = [{ home: 2, away: 1, date: "2026-12-13T10:00:00Z" }];
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(s))), s);
});
for (const patch of [
  { volume: 3 },
  { version: 9 },
  { minutes: { fake: 40 } },
  { trophies: ["unknown"] },
  { career: [{ home: -1, away: 0, date: "x" }] },
  { name: "x".repeat(29) },
  { quality: "fake4k" },
])
  test("malformed save is rejected: " + Object.keys(patch)[0], () =>
    assert.throws(() => validateSave({ ...freshSave(), ...patch })),
  );
test("corrupt storage recovers without claiming the save is valid", () => {
  const r = loadSave({ getItem: () => "{bad" });
  assert.ok(r.error);
  assert.deepEqual(r.save, freshSave());
});
test("all 100 shuffled puzzles have solvable parity and all tiles", () => {
  for (let n = 0; n < 100; n++) {
    const a = shuffledPuzzle();
    assert.equal(new Set(a).size, 16);
    let inversions = 0;
    for (let i = 0; i < 16; i++)
      for (let j = i + 1; j < 16; j++)
        if (a[i] && a[j] && a[i] > a[j]) inversions++;
    const row = 4 - Math.floor(a.indexOf(0) / 4);
    assert.equal((inversions + row) % 2, 1);
  }
});
test("official Brand-Rules banner remains byte-identical", () => {
  const d = readFileSync("public/brand/hephzibah-behulah-banner.jpg");
  const gitHash = createHash("sha1")
    .update(Buffer.from(`blob ${d.length}\0`))
    .update(d)
    .digest("hex");
  assert.equal(gitHash, "f7b0e4a650d861fb9d52ed91ea894edec030e03b");
});
test("manual player selection remains selected while possession is unchanged", () => {
  const m = new Match();
  m.action("switch");
  const id = m.controlled;
  m.tick(0.05);
  assert.equal(m.controlled, id);
});
test("portrait controls follow the rotated pitch camera", async () => {
  const { screenMovement } = await import("../football/src/match.js");
  assert.deepEqual(screenMovement(0, -1, true), { x: 1, z: 0 });
  assert.deepEqual(screenMovement(1, 0, true), { x: -0, z: 1 });
  assert.deepEqual(screenMovement(1, -1, false), { x: 1, z: -1 });
});
