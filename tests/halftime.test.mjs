import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Match, BALL_RADIUS } from "../football/src/match.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
import { offsideAtKick } from "../football/src/offside.js";
const selection = JSON.parse(
  readFileSync(new URL("./fixtures/real-match.json", import.meta.url), "utf8"),
);
function interval(options = {}) {
  const m = new Match({ selection, ...options });
  m.time = m.duration / 2 - 0.01;
  m.tick(0.02);
  return m;
}
test("the first-half whistle stops the clock until the player starts the second half", () => {
  const m = interval();
  assert.equal(m.phase, "halftime");
  assert.equal(m.time, 90);
  assert.equal(m.half, 1);
  assert.ok(m.events.some((e) => e.type === "halftime"));
  m.tick(0.05, { x: 1 });
  assert.equal(m.time, 90);
  assert.equal(m.phase, "halftime");
  m.startSecondHalf();
  assert.equal(m.phase, "playing");
  assert.equal(m.half, 2);
  m.tick(0.02);
  assert.ok(m.time > 90);
});
test("halftime preserves score, source identities, statistics and fatigue while swapping formation ends", () => {
  const m = interval();
  m.score = [2, 1];
  m.stats.passes = 7;
  m.players[9].stamina = 0.37;
  const homes = m.players.map((p) => [p.homeX, p.homeZ, p.externalId]);
  m.startSecondHalf();
  assert.deepEqual(m.score, [2, 1]);
  assert.equal(m.stats.passes, 7);
  assert.equal(m.players[9].stamina, 0.37);
  m.players.forEach((p, i) => {
    assert.equal(p.homeX, -homes[i][0]);
    assert.equal(p.homeZ, -homes[i][1]);
    assert.equal(p.externalId, homes[i][2]);
  });
  assert.deepEqual([m.attackDirection(0), m.attackDirection(1)], [-1, 1]);
  assert.equal(m.players[m.ball.owner].team, 1);
});
for (const kickoffTeam of [0, 1])
  test(`second-half kickoff belongs to the opposite team from initial team ${kickoffTeam}`, () => {
    const m = new Match({ selection, kickoffTeam });
    assert.equal(m.players[m.ball.owner].team, kickoffTeam);
    m.time = 89.99;
    m.tick(0.02);
    m.startSecondHalf();
    assert.equal(m.players[m.ball.owner].team, 1 - kickoffTeam);
  });
test("kickoff players stay in their own half and opponents outside the centre-circle distance", () => {
  const m = new Match({ selection });
  for (const p of m.players) {
    assert.ok(p.x * m.attackDirection(p.team) <= 0);
    if (p.team === 1) assert.ok(Math.hypot(p.x, p.z) >= 9.149);
  }
});
test("shots and through balls use the user's reversed second-half attacking direction", () => {
  const m = interval();
  m.startSecondHalf();
  m.controlled = 9;
  m.ball.owner = 9;
  m.ball.x = m.players[9].x;
  m.action("shoot");
  assert.ok(m.ball.vx < 0);
  const away = interval({ selection: { ...selection, controlledTeam: 1 } });
  away.startSecondHalf();
  away.ball.owner = away.controlled;
  away.ball.x = away.players[away.controlled].x;
  away.action("shoot");
  assert.ok(away.ball.vx > 0);
});
for (const [x, expected] of [
  [-53, 0],
  [53, 1],
])
  test(`second-half goal at x=${x} is attributed to the actual attacking team`, () => {
    const m = interval();
    m.startSecondHalf();
    Object.assign(m.ball, {
      owner: null,
      x,
      z: 0,
      y: BALL_RADIUS,
      vx: 0,
      vz: 0,
      vy: 0,
      cooldown: 1,
    });
    m.tick(0.001);
    assert.equal(m.score[expected], 1);
    assert.equal(m.phase, "goal");
  });
test("second-half goal-kick defending team is determined by the changed ends", () => {
  const m = interval();
  m.startSecondHalf();
  Object.assign(m.ball, {
    owner: null,
    x: 53,
    z: 8,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 1,
    last: 1,
  });
  m.tick(0.001);
  assert.equal(m.restart.label, "GOAL KICK");
  assert.equal(m.restart.team, 0);
});
test("offside judgement supports the reversed second-half direction", () => {
  const players = [
    { id: 9, team: 0, x: -10 },
    { id: 8, team: 0, x: -40 },
    { id: 11, team: 1, x: -49 },
    { id: 12, team: 1, x: -30 },
  ];
  assert.deepEqual(
    offsideAtKick(players, 0, { x: -10 }, 9, false, -1).candidates,
    [8],
  );
});
test("halftime and second-half continuation restore exact poses and future formation ends", () => {
  const m = interval(),
    first = restoreMatch(new Match({ selection }), captureMatch(m));
  assert.equal(first.phase, "halftime");
  assert.equal(first.time, 90);
  first.startSecondHalf();
  const data = captureMatch(first),
    restored = restoreMatch(new Match({ selection }), data);
  assert.equal(restored.half, 2);
  assert.deepEqual(
    restored.players.map((p) => [p.x, p.z, p.homeX, p.homeZ]),
    first.players.map((p) => [p.x, p.z, p.homeX, p.homeZ]),
  );
  assert.throws(() => restored.startSecondHalf(), /interval/);
});
test("legacy late-match saves keep their recorded positions and do not invent an interval", () => {
  const m = new Match({ selection });
  m.time = 179.99;
  const data = captureMatch(m);
  delete data.half;
  delete data.firstKickoff;
  const restored = restoreMatch(new Match({ selection }), data);
  restored.tick(0.001);
  assert.equal(restored.phase, "playing");
  assert.ok(restored.time > 179.99);
  restored.tick(0.02);
  assert.equal(restored.phase, "finished");
});
test("extra time has a real interval between its two fifteen-minute halves", () => {
  const m = interval({
    selection: { ...selection, ucl: { stage: "extra-time" } },
    duration: 60,
  });
  assert.equal(m.time, 30);
  m.startSecondHalf();
  assert.equal(m.half, 2);
  m.time = 59.99;
  m.tick(0.02);
  assert.equal(m.phase, "finished");
});
test("untimed training never forces an interval and corrupt halftime metadata is rejected", () => {
  const m = new Match({ selection, training: true, duration: 1 });
  m.time = 0.49;
  m.tick(0.02);
  assert.equal(m.phase, "playing");
  const bad = captureMatch(interval());
  bad.half = 2;
  assert.throws(() => validateMatchSave(bad), /halftime/);
});
for (const [name, right, up, expected] of [
  ["broadcast", { x: 1, z: 0 }, { x: 0, z: -1 }, { x: 0, z: -1 }],
  ["portrait", { x: 0, z: 1 }, { x: 1, z: 0 }, { x: 1, z: 0 }],
  [
    "reversed pro view",
    { x: 1, z: -1 },
    { x: -1, z: -1 },
    { x: -Math.SQRT1_2, z: -Math.SQRT1_2 },
  ],
])
  test(`screen-up movement follows ${name} camera orientation`, async () => {
    const { cameraMovement } = await import("../football/src/match.js");
    const actual = cameraMovement(0, -1, right, up);
    assert.ok(Math.abs(actual.x - expected.x) < 1e-9);
    assert.ok(Math.abs(actual.z - expected.z) < 1e-9);
  });
