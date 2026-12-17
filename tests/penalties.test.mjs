import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PenaltyMatch } from "../football/src/penalties.js";
import { shootoutResult } from "../football/src/shootout-rules.js";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
const selection = {
  ...JSON.parse(
    readFileSync(
      new URL("./fixtures/real-match.json", import.meta.url),
      "utf8",
    ),
  ),
  ucl: { stage: "penalties" },
};
const attempt = (team, goal) => ({ team, goal });
test("shootouts terminate early when remaining first-five kicks cannot change the winner", () => {
  const a = Array.from({ length: 6 }, (_, i) => attempt(i % 2, i % 2 === 0));
  assert.deepEqual(shootoutResult(a), {
    taken: [3, 3],
    score: [3, 0],
    winner: 0,
  });
  assert.throws(() => shootoutResult([...a, attempt(0, false)]), /order/);
});
test("sudden death ends only after both teams have taken an equal number of kicks", () => {
  const a = Array.from({ length: 10 }, (_, i) => attempt(i % 2, true));
  assert.equal(shootoutResult(a).winner, null);
  a.push(attempt(0, true));
  assert.equal(shootoutResult(a).winner, null);
  a.push(attempt(1, false));
  assert.equal(shootoutResult(a).winner, 0);
});
test("invalid kick order and non-boolean outcomes are rejected", () => {
  assert.throws(() => shootoutResult([attempt(1, true)]), /order/);
  assert.throws(() => shootoutResult([attempt(0, "goal")]), /order/);
});
const ticks = (m, n) => {
  for (let i = 0; i < n; i++) m.tick(0.02, {});
};
test("user aiming and release produce an actual physical miss beyond the post", () => {
  const m = new PenaltyMatch({ selection });
  for (let i = 0; i < 80; i++) m.tick(0.02, { x: 1 });
  m.action("shoot", 0.8);
  ticks(m, 30);
  assert.equal(m.shootout.attempts[0].goal, false);
  assert.equal(m.shootout.attempts[0].outcome, "wide");
});
test("an on-target high shot crosses the goal line and updates only its team", () => {
  const m = new PenaltyMatch({ selection });
  m.shootout.aimZ = 2.5;
  m.shootout.aimHeight = 2.3;
  m.action("shoot", 0.9);
  ticks(m, 30);
  assert.equal(m.shootout.attempts[0].goal, true);
  assert.deepEqual(m.score, [1, 0]);
});
test("a keeper collision records a save rather than a preselected goal result", () => {
  const m = new PenaltyMatch({
    selection: { ...selection, controlledTeam: 1 },
  });
  m.shootout.aimZ = 0;
  m.shootout.aimHeight = 0.5;
  m.strike(0.5);
  ticks(m, 30);
  assert.equal(m.shootout.attempts[0].outcome, "saved");
  assert.deepEqual(m.score, [0, 0]);
});
test("each kick alternates shooter and keeper control using actual sourced players", () => {
  const m = new PenaltyMatch({ selection });
  assert.equal(m.players[m.controlled].team, 0);
  m.shootout.aimZ = 4.4;
  m.action("shoot", 0.8);
  ticks(m, 100);
  assert.equal(m.shootout.turn, 1);
  assert.equal(m.players[m.controlled].team, 0);
  assert.equal(m.players[m.controlled].gk, true);
});
test("aim and mid-flight continuation preserve exact shootout state and physical result", () => {
  const m = new PenaltyMatch({ selection });
  m.shootout.aimZ = 2.5;
  m.shootout.aimHeight = 2.3;
  m.action("shoot", 0.8);
  ticks(m, 3);
  const data = captureMatch(m),
    restored = restoreMatch(new PenaltyMatch({ selection }), data);
  assert.deepEqual(restored.shootout, m.shootout);
  ticks(m, 30);
  ticks(restored, 30);
  assert.deepEqual(restored.score, m.score);
  assert.deepEqual(restored.shootout.attempts, m.shootout.attempts);
});
test("corrupt save totals, participant identities and ball ownership are rejected", () => {
  const m = new PenaltyMatch({ selection }),
    saved = captureMatch(m);
  const badScore = structuredClone(saved);
  badScore.score[0] = 4;
  assert.throws(() => validateMatchSave(badScore), /disagrees/);
  const badPlayer = structuredClone(saved);
  badPlayer.shootout.keeper = 1;
  assert.throws(() => validateMatchSave(badPlayer), /participants/);
  const badBall = structuredClone(saved);
  badBall.ball.owner = null;
  assert.throws(() => validateMatchSave(badBall), /ownership/);
});
test("all eleven eligible players, including the goalkeeper, take a kick before any repeat", () => {
  const m = new PenaltyMatch({ selection });
  m.shootout.attempts = Array.from({ length: 20 }, (_, i) =>
    attempt(i % 2, true),
  );
  m.score = [10, 10];
  m.setupKick();
  assert.equal(m.players[m.shootout.taker].gk, true);
  assert.doesNotThrow(() => captureMatch(m));
});
