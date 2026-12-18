import { penaltyScenario as scenario } from "./helpers/penalty-scenario.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Match, BALL_RADIUS } from "../football/src/match.js";
import { inDefendingPenaltyArea } from "../football/src/in-match-penalty.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
import { matchCommentary } from "../football/src/commentary.js";
const source = JSON.parse(
  readFileSync(new URL("./fixtures/real-match.json", import.meta.url), "utf8"),
);
function award(m) {
  m.attemptTackle(m.players[12]);
  assert.equal(m.penalty?.status, "setup");
  return m;
}
function ready(m) {
  for (let i = 0; i < 60 && m.penalty?.status !== "aim"; i++) m.tick(0.05, {});
  assert.equal(m.penalty?.status, "aim");
  return m;
}
function finish(m) {
  for (let i = 0; i < 120 && m.penalty; i++) m.tick(0.05, {});
  assert.equal(m.penalty, null);
  return m;
}
function goal(m) {
  ready(m);
  m.players[m.penalty.keeperId].z = -3.5 * m.penalty.direction;
  m.action("aim-right");
  m.action("shoot", 0.8);
  return finish(m);
}
test("penalty-area boundaries include their lines at either end of the fixed pitch", () => {
  for (const direction of [1, -1]) {
    assert.ok(
      inDefendingPenaltyArea({ x: direction * 36, z: 20.16 }, direction),
    );
    assert.ok(
      inDefendingPenaltyArea({ x: direction * 52.5, z: -20.16 }, direction),
    );
    assert.ok(
      !inDefendingPenaltyArea({ x: direction * 35.999, z: 0 }, direction),
    );
    assert.ok(
      !inDefendingPenaltyArea({ x: direction * 45, z: 20.161 }, direction),
    );
    assert.ok(!inDefendingPenaltyArea({ x: -direction * 45, z: 0 }, direction));
  }
});
test("fouls use the victim contact location and equivalent wrapped headings", () => {
  for (const half of [1, 2]) {
    const m = scenario({ half });
    m.players[9].angle = Math.PI - 0.01;
    m.players[12].angle = -Math.PI + 0.01;
    award(m);
    assert.equal(m.restart.x, m.attackDirection(0) * 41.5);
    assert.equal(m.restart.team, 0);
  }
  const outside = scenario();
  outside.players[9].x = 35.9;
  outside.players[12].x = 37;
  outside.attemptTackle(outside.players[12]);
  assert.equal(outside.penalty, null);
  assert.equal(outside.restart.x, 35.9);
  assert.match(outside.restart.label, /FREE KICK/);
});
test("actual box-defending challenges can award a user penalty or legally win the ball", () => {
  const careless = scenario();
  careless.tick(0.05, {});
  assert.equal(careless.penalty?.status, "setup");
  assert.ok(careless.events.some((e) => e.type === "foul" && e.penalty));
  const clean = scenario();
  clean.players[12].x = 46.2;
  clean.players[12].angle = -Math.PI / 2;
  clean.tick(0.05, {});
  assert.equal(clean.penalty, null);
  assert.equal(clean.ball.owner, 12);
  assert.equal(clean.ball.last, 1);
  assert.equal(clean.stats.tackles, 0);
});
test("penalty preparation fixes the ball and keeper while every other outfielder waits legally", () => {
  for (const half of [1, 2]) {
    const m = ready(award(scenario({ half }))),
      r = m.penalty,
      dir = r.direction;
    assert.equal(m.time, 3);
    assert.equal(m.ball.x, dir * 41.5);
    assert.equal(m.ball.y, BALL_RADIUS);
    assert.equal(m.ball.owner, r.takerId);
    assert.equal(m.players[r.keeperId].x, dir * 52.5);
    for (const p of m.players.filter(
      (p) => ![r.takerId, r.keeperId].includes(p.id),
    )) {
      assert.ok(dir * (p.x - r.x) < 0);
      assert.ok(Math.hypot(p.x - r.x, p.z) >= 9.15);
      assert.ok(!inDefendingPenaltyArea(p, dir));
    }
    const before = m.players[r.takerId].x;
    m.tick(0.05, { x: 1, z: -1 });
    assert.equal(m.players[r.takerId].x, before);
    assert.equal(m.ball.x, r.x);
    assert.ok(r.aimZ * dir > 0);
  }
});
test("user penalty goals come from the physical ball crossing either goal line", () => {
  for (const half of [1, 2]) {
    const m = goal(award(scenario({ half })));
    assert.equal(m.score[0], 1);
    assert.equal(m.phase, "goal");
    assert.equal(m.stats.shots, 1);
    assert.ok(m.replay.some((f) => f.ball.x * m.attackDirection(0) > 42));
  }
});
test("a physically wide penalty yields a goal kick without awarding a goal", () => {
  const m = ready(award(scenario()));
  m.players[m.penalty.keeperId].z = -3.5;
  m.penalty.aimZ = 4.4;
  m.action("shoot", 0.8);
  finish(m);
  assert.deepEqual(m.score, [0, 0]);
  assert.equal(m.restart.label, "GOAL KICK");
  assert.equal(m.restart.team, 1);
});
test("a keeper can stop a centre penalty and normal play continues", () => {
  const m = ready(award(scenario()));
  const keeper = m.penalty.keeperId;
  m.action("shoot", 0.6);
  finish(m);
  assert.deepEqual(m.score, [0, 0]);
  assert.equal(m.ball.owner, keeper);
  assert.equal(m.phase, "playing");
});
test("opponent penalties allow keeper movement before the AI makes a physical kick", () => {
  const m = ready(award(scenario({ userTeam: 1 })));
  const keeper = m.penalty.keeperId;
  assert.equal(m.controlled, keeper);
  m.tick(0.05, { x: -1 });
  assert.ok(m.players[keeper].z < 0);
  assert.equal(m.players[keeper].x, 52.5);
  for (let i = 0; i < 50 && m.penalty?.status === "aim"; i++) m.tick(0.05, {});
  assert.equal(m.penalty?.status, "flight");
  assert.equal(m.ball.owner, null);
  assert.ok(m.ball.vx > 0);
  m.action("switch");
  assert.equal(m.controlled, keeper);
  m.tick(0.05, { x: 1 });
  assert.equal(m.players[keeper].angle, -Math.PI / 2);
});
test("a penalty taker touching again before another player concedes an indirect free kick", () => {
  const m = ready(award(scenario()));
  const taker = m.penalty.takerId;
  m.action("shoot", 0.7);
  const p = m.players[taker];
  Object.assign(m.ball, {
    x: p.x + 0.1,
    z: p.z,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
  });
  m.tick(0.05, {});
  assert.equal(m.phase, "restart");
  assert.equal(m.restart.team, 1);
  assert.equal(m.restart.indirect, true);
  assert.match(m.restart.label, /SECOND TOUCH/);
  assert.deepEqual(m.score, [0, 0]);
});
test("another player touching the ball restores the taker’s normal right to play it", () => {
  const m = ready(award(scenario()));
  const taker = m.penalty.takerId,
    keeper = m.penalty.keeperId;
  m.action("shoot", 0.7);
  const k = m.players[keeper];
  Object.assign(m.ball, {
    x: k.x - 0.1,
    z: k.z,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
  });
  m.tick(0.05, {});
  assert.equal(m.ball.owner, keeper);
  assert.equal(m.penalty, null);
  const p = m.players[taker];
  Object.assign(m.ball, {
    owner: null,
    x: p.x + 0.1,
    z: p.z,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
  });
  m.tick(0.05, {});
  assert.equal(m.ball.owner, taker);
  assert.equal(m.phase, "playing");
});
test("a penalty is completed before halftime or fulltime can end the period", () => {
  for (const half of [1, 2]) {
    const boundary = half === 1 ? 2 : 4;
    const m = ready(
      award(scenario({ half, time: boundary - 0.01, duration: 4 })),
    );
    m.players[m.penalty.keeperId].z = -3.5 * m.penalty.direction;
    m.action("aim-right");
    m.action("shoot", 0.8);
    m.tick(0.05, {});
    assert.equal(m.penalty?.extended, true);
    assert.equal(m.time, boundary);
    assert.equal(m.phase, "playing");
    finish(m);
    assert.equal(m.score[0], 1);
    for (let i = 0; i < 100 && !["halftime", "finished"].includes(m.phase); i++)
      m.tick(0.05, {});
    assert.equal(m.phase, half === 1 ? "halftime" : "finished");
    assert.equal(m.score[0], 1);
  }
});
test("setup, aim and flight saves recover validated penalty state and the physical outcome", () => {
  const m = award(scenario());
  for (const stage of ["setup", "aim", "flight"]) {
    if (stage === "aim") ready(m);
    if (stage === "flight") {
      m.players[m.penalty.keeperId].z = -3.5;
      m.action("aim-right");
      m.action("shoot", 0.8);
      m.tick(0.05, {});
    }
    const saved = captureMatch(m);
    const restored = new Match({
      selection: saved.selection,
      duration: saved.duration,
    });
    restoreMatch(restored, saved);
    assert.deepEqual(restored.penalty, m.penalty);
    assert.deepEqual(restored.ball, m.ball);
    if (stage === "flight") {
      finish(m);
      finish(restored);
      assert.deepEqual(restored.score, m.score);
    }
  }
  const legacy = captureMatch(new Match({ selection: source }));
  delete legacy.lastBoxChallengeAt;
  assert.ok(validateMatchSave(legacy));
  const bad = captureMatch(ready(award(scenario())));
  for (const change of [
    (s) => (s.restart.takerId = 99),
    (s) => (s.restart.keeperId = 12),
    (s) => (s.restart.aimZ = Infinity),
    (s) => (s.restart.status = "flight"),
    (s) => (s.ball.owner = null),
    (s) => (s.ball.x = 0),
    (s) => (s.players[s.restart.keeperId].x = 50),
    (s) => (s.players[1].x = 45),
    (s) => (s.restart.extended = true),
    (s) => (s.lastBoxChallengeAt = s.time + 1),
  ]) {
    const copy = structuredClone(bad);
    change(copy);
    assert.throws(() => validateMatchSave(copy));
  }
});
test("keeper commitment does not read the user aim and commentary distinguishes a penalty", () => {
  const a = ready(award(scenario())),
    b = ready(award(scenario()));
  a.action("aim-left");
  b.action("aim-right");
  a.action("shoot", 0.6);
  b.action("shoot", 0.6);
  assert.equal(a.penalty.keeperTarget, b.penalty.keeperTarget);
  assert.match(
    matchCommentary({ type: "foul", penalty: true }, a, source),
    /penalty kick/,
  );
});

test("extended penalties that miss or are saved end the period without a playable restart", () => {
  for (const half of [1, 2])
    for (const outcome of ["wide", "saved"]) {
      const boundary = half === 1 ? 2 : 4;
      const m = ready(
        award(scenario({ half, time: boundary - 0.01, duration: 4 })),
      );
      if (outcome === "wide") {
        m.players[m.penalty.keeperId].z = -3.5 * m.penalty.direction;
        m.penalty.aimZ = 4.4 * m.penalty.direction;
      }
      m.action("shoot", 0.6);
      for (
        let i = 0;
        i < 80 && !["halftime", "finished"].includes(m.phase);
        i++
      )
        m.tick(0.05, {});
      assert.equal(m.phase, half === 1 ? "halftime" : "finished");
      assert.equal(m.time, boundary);
      assert.deepEqual(m.score, [0, 0]);
    }
});
