import { test } from "node:test";
import assert from "node:assert/strict";
import { Match } from "../football/src/match.js";
import { sampleReplay } from "../football/src/replay.js";
test("goal replay includes the crossing and retains the original score and control", () => {
  const m = new Match();
  m.tick(0.02);
  Object.assign(m.ball, {
    owner: null,
    x: 52.4,
    z: 0,
    y: 0.3,
    vx: 8,
    cooldown: 1,
  });
  m.tick(0.04);
  const goal = sampleReplay(m.replay, 1);
  assert.ok(goal.ball.x > 52.5);
  assert.deepEqual(goal.score, [1, 0]);
  assert.deepEqual(m.replay[0].score, [0, 0]);
  assert.equal(goal.players[goal.controlled].id, m.controlled);
});
test("uneven simulation ticks interpolate position and turn across the shortest arc", () => {
  const m = new Match();
  for (const dt of [0.01, 0.05, 0.02]) m.tick(dt);
  const [a, b] = m.frames;
  a.players[0].angle = Math.PI - 0.1;
  b.players[0].angle = -Math.PI + 0.1;
  a.ball.x = 1;
  b.ball.x = 3;
  const mid = sampleReplay(m.frames, 0.025);
  assert.ok(Math.abs(mid.ball.x - 2) < 1e-8);
  assert.ok(Math.abs(mid.players[0].angle - Math.PI) < 1e-8);
});
