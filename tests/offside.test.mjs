import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  offsideAtKick,
  offsideOnTouch,
  validateOffsideState,
} from "../football/src/offside.js";
import { Match, BALL_RADIUS } from "../football/src/match.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
const selection = JSON.parse(
  readFileSync(new URL("./fixtures/real-match.json", import.meta.url), "utf8"),
);
function positions(team = 0) {
  const d = team === 0 ? 1 : -1;
  return [
    { id: team * 11 + 9, team, x: 10 * d, z: 0 },
    { id: team * 11 + 8, team, x: 40 * d, z: 0 },
    { id: (1 - team) * 11, team: 1 - team, x: 49 * d, z: 0, gk: true },
    { id: (1 - team) * 11 + 1, team: 1 - team, x: 30 * d, z: 20 },
  ];
}
for (const team of [0, 1])
  test(`offside uses the second-last opponent for attacking team ${team}`, () => {
    const p = positions(team),
      state = offsideAtKick(p, team, { x: p[0].x }, p[0].id);
    assert.deepEqual(state.candidates, [p[1].id]);
    assert.equal(offsideOnTouch(state, p[1]), true);
    assert.equal(offsideOnTouch(state, p[2]), false);
  });
for (const [name, x, ballX] of [
  ["level with second-last opponent", 30, 10],
  ["level with ball", 40, 40],
  ["behind ball", 40, 45],
  ["inside own half", -5, -10],
])
  test(`${name} is onside`, () => {
    const p = positions();
    p[1].x = x;
    assert.equal(offsideAtKick(p, 0, { x: ballX }, 9), null);
  });
test("the goalkeeper need not be the last opponent", () => {
  const p = positions();
  p[2].x = 30;
  p[3].x = 49;
  assert.ok(offsideAtKick(p, 0, { x: 10 }, 9));
});
test("positions are frozen at the teammate's touch, not reassessed at reception", () => {
  const p = positions(),
    state = offsideAtKick(p, 0, { x: 10 }, 9);
  p[1].x = 15;
  assert.equal(offsideOnTouch(state, p[1]), true);
  p[1].x = 25;
  const onside = offsideAtKick(p, 0, { x: 10 }, 9);
  p[1].x = 40;
  assert.equal(offsideOnTouch(onside, p[1]), false);
});
test("a direct exempt restart does not produce an offside candidate", () => {
  assert.equal(offsideAtKick(positions(), 0, { x: 10 }, 9, true), null);
});
function scenario() {
  const m = new Match({ selection });
  for (const p of m.players) {
    p.x = p.team ? 15 : -30;
    p.z = 20 + (p.id % 11) * 0.8;
  }
  Object.assign(m.players[11], { x: 49, z: 0 });
  Object.assign(m.players[12], { x: 30, z: 20 });
  Object.assign(m.players[9], { x: 10, z: 0 });
  Object.assign(m.players[8], { x: 40, z: 0 });
  Object.assign(m.ball, { owner: 9, x: 10, z: 0, y: BALL_RADIUS });
  m.controlled = 9;
  return m;
}
function receive(m) {
  Object.assign(m.ball, {
    owner: null,
    x: 40,
    z: 0,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
  });
  m.tick(0.001);
}
test("being in an offside position alone does not stop play; receiving stops it", () => {
  const m = scenario();
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  assert.equal(m.phase, "playing");
  receive(m);
  assert.equal(m.phase, "restart");
  assert.equal(m.restart.team, 1);
  assert.equal(m.restart.indirect, true);
  assert.match(m.restart.label, /OFFSIDE/);
  assert.deepEqual(m.offsides, [1, 0]);
  assert.deepEqual(m.score, [0, 0]);
});
test("an originally onside runner remains legal after moving beyond the defence", () => {
  const m = scenario();
  m.players[8].x = 25;
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  m.players[8].x = 40;
  receive(m);
  assert.equal(m.phase, "playing");
  assert.equal(m.ball.owner, 8);
  assert.deepEqual(m.offsides, [0, 0]);
});
for (const label of ["THROW-IN", "CORNER", "GOAL KICK"])
  test(`${label} exemption is consumed by one direct kick only`, () => {
    const m = scenario();
    m.phase = "restart";
    m.wait = 0;
    m.restart = { team: 0, x: 10, z: 0, label };
    m.tick(0.01);
    const taker = m.players[m.ball.owner];
    m.kick(taker, 18, { x: 40, z: 0 });
    assert.equal(m.offside, null);
    assert.equal(m.nextKickExemptTeam, null);
    m.kick(taker, 18, { x: 40, z: 0 });
    assert.ok(m.offside?.candidates.includes(8));
  });
test("save/reload preserves an in-flight offside judgement and subsequent restart", () => {
  const m = scenario();
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  const saved = captureMatch(m),
    restored = restoreMatch(new Match({ selection }), saved);
  assert.deepEqual(restored.offside, m.offside);
  receive(restored);
  assert.equal(restored.restart.team, 1);
  assert.equal(restored.offsides[0], 1);
});
test("corrupt candidate teams, duplicates and restart exemptions are rejected", () => {
  assert.throws(
    () => validateOffsideState({ team: 0, kickerId: 9, candidates: [11] }),
    /Invalid/,
  );
  assert.throws(
    () => validateOffsideState({ team: 0, kickerId: 9, candidates: [8, 8] }),
    /Invalid/,
  );
  const saved = captureMatch(scenario());
  saved.nextKickExemptTeam = 2;
  assert.throws(() => validateMatchSave(saved), /exemption/);
});
for (const [name, x, last, label, team] of [
  ["direct goal", 53, 0, "GOAL KICK", 1],
  ["direct own goal", -53, 0, "CORNER", 1],
])
  test(`an indirect kick's ${name} is disallowed with the correct restart`, () => {
    const m = scenario();
    m.indirect = { team: 0, takerId: 9, kicked: true };
    Object.assign(m.ball, {
      owner: null,
      x,
      z: 0,
      y: BALL_RADIUS,
      vx: 0,
      vz: 0,
      vy: 0,
      last,
      cooldown: 1,
    });
    m.tick(0.001);
    assert.deepEqual(m.score, [0, 0]);
    assert.equal(m.restart.label, label);
    assert.equal(m.restart.team, team);
  });
test("another player's legal touch clears the indirect-goal restriction", () => {
  const m = scenario();
  m.indirect = { team: 0, takerId: 9, kicked: true };
  receive(m);
  assert.equal(m.indirect, null);
  Object.assign(m.ball, {
    owner: null,
    x: 53,
    z: 0,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    last: 0,
    cooldown: 1,
  });
  m.tick(0.001);
  assert.equal(m.score[0], 1);
});
test("a kicker's second touch before another player receives gives an indirect kick to opponents", () => {
  const m = scenario();
  m.indirect = { team: 0, takerId: 8, kicked: true };
  receive(m);
  assert.equal(m.restart.team, 1);
  assert.match(m.restart.label, /SECOND TOUCH/);
  assert.deepEqual(m.score, [0, 0]);
});
test("awarded offside free kicks retain indirect status through the taker's kick and save/reload", () => {
  const m = scenario();
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  receive(m);
  m.wait = 0;
  m.tick(0.001);
  const taker = m.players[m.ball.owner];
  assert.equal(m.indirect.team, 1);
  assert.equal(m.indirect.kicked, false);
  m.kick(taker, 18, { x: -20, z: 0 });
  assert.equal(m.indirect.kicked, true);
  const restored = restoreMatch(new Match({ selection }), captureMatch(m));
  assert.deepEqual(restored.indirect, m.indirect);
});
test("opponents retreat to the indirect restart distance and the user takes a stationary kick", () => {
  const m = scenario();
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  receive(m);
  m.userTeam = 1;
  m.wait = 0;
  m.tick(0.001);
  const taker = m.players[m.controlled],
    before = { x: taker.x, z: taker.z };
  for (const p of m.players.filter((p) => p.team === 0))
    assert.ok(Math.hypot(p.x - m.restart.x, p.z - m.restart.z) >= 9.149);
  m.tick(0.02, { x: -1 });
  assert.equal(taker.x, before.x);
  assert.equal(taker.z, before.z);
  assert.equal(m.ball.x, m.restart.x);
  m.action("pass");
  assert.equal(m.indirect.kicked, true);
  assert.equal(m.ball.owner, null);
});
test("opposition AI passes its indirect restart instead of carrying the stationary ball", () => {
  const m = scenario();
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  receive(m);
  m.wait = 0;
  m.tick(0.001);
  m.tick(0.02, {});
  assert.equal(m.indirect.kicked, true);
  assert.equal(m.ball.owner, null);
});
