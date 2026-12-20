import { test } from "node:test";
import assert from "node:assert/strict";
import { penaltyScenario } from "./helpers/penalty-scenario.mjs";
import {
  captureMatch,
  restoreMatch,
  validateMatchSave,
} from "../football/src/saves.js";
import { applySubstitutions } from "../football/src/substitutions.js";
function foul(m, id = 12) {
  const p = m.players[id],
    carrier = m.players[9];
  m.phase = "playing";
  m.ball.owner = 9;
  carrier.x = 6;
  p.x = 5;
  p.z = carrier.z;
  p.angle = carrier.angle;
  m.attemptTackle(p);
}
test("second yellow removes the offender from control, switching and substitution across reload", () => {
  const m = penaltyScenario({ userTeam: 1 });
  foul(m);
  assert.equal(m.cards[0].second, false);
  const resumed = restoreMatch(
    penaltyScenario({ userTeam: 1 }),
    captureMatch(m),
  );
  foul(resumed);
  assert.equal(resumed.cards[1].second, true);
  assert.notEqual(resumed.controlled, 12);
  const saved = captureMatch(resumed);
  const restored = restoreMatch(penaltyScenario({ userTeam: 1 }), saved);
  assert.ok(restored.players[12].sentOff);
  assert.throws(() => applySubstitutions(restored, [{ slot: 1 }]), /Dismissed/);
  restored.phase = "playing";
  restored.action("switch");
  assert.notEqual(restored.controlled, 12);
  saved.controlled = 12;
  assert.throws(() => validateMatchSave(saved), /dismissed/);
});
test("a fifth dismissal abandons play without a recorded win", () => {
  const m = penaltyScenario({ userTeam: 1 });
  for (let id = 12; id < 17; id++) {
    foul(m, id);
    foul(m, id);
  }
  assert.equal(m.phase, "abandoned");
  assert.equal(captureMatch(m), null);
  const time = m.time;
  m.tick(0.05);
  assert.equal(m.time, time);
});

function breakaway(half = 1) {
  const m = penaltyScenario({ userTeam: 1, half, time: half === 1 ? 10 : 40 });
  const direction = m.attackDirection(0);
  m.players[9].x = 32 * direction;
  m.players[12].x = 31 * direction;
  m.players[11].x = 49 * direction;
  m.players[11].z = 0;
  m.ball.x = 32.8 * direction;
  return m;
}
for (const half of [1, 2])
  test(
    "last outfield defender denying a clear chance gets a straight red in half " +
      half,
    () => {
      const m = breakaway(half);
      m.action("tackle");
      assert.equal(m.cards[0].reason, "denied-clear-chance");
      assert.equal(m.cards[0].second, false);
      assert.equal(m.phase, "restart");
      assert.equal(m.restart.team, 0);
      const save = captureMatch(m);
      const restored = restoreMatch(breakaway(half), save);
      assert.equal(restored.players[12].sentOff, true);
      assert.notEqual(restored.controlled, 12);
      save.cards[0].second = true;
      assert.throws(() => validateMatchSave(save), /card history/);
    },
  );
test("cover, movement away from goal and a ball challenge inside the area retain yellow", () => {
  for (const scenario of ["cover", "away", "box"]) {
    const m =
      scenario === "box" ? penaltyScenario({ userTeam: 1 }) : breakaway();
    if (scenario === "cover") Object.assign(m.players[13], { x: 38, z: 2 });
    if (scenario === "away")
      m.players[9].angle = m.players[12].angle = -Math.PI / 2;
    m.action("tackle");
    assert.equal(m.cards.length, 1);
    assert.equal(m.cards[0].reason, undefined);
    assert.ok(!m.players[12].sentOff);
  }
});

test("dismissed keeper is replaced by an active defender for the penalty, reload and second half", () => {
  const m = penaltyScenario({ userTeam: 1 });
  const keeper = m.players[11];
  foul(m, 11);
  m.phase = "playing";
  Object.assign(m.players[9], { x: 45, z: 0 });
  Object.assign(keeper, { x: 44, z: 0 });
  m.ball.owner = 9;
  m.controlled = 11;
  m.action("tackle");
  assert.ok(keeper.sentOff);
  assert.equal(m.penalty.keeperId, 12);
  assert.equal(m.cards[1].replacement, m.players[12].name);
  for (let i = 0; i < 60 && m.penalty.status === "setup"; i++) m.tick(0.05);
  assert.equal(m.controlled, 12);
  const save = captureMatch(m);
  const restored = restoreMatch(penaltyScenario({ userTeam: 1 }), save);
  assert.deepEqual(
    restored.players.filter((p) => p.gk).map((p) => p.id),
    [0, 12],
  );
  assert.throws(
    () => applySubstitutions(restored, [{ slot: 1 }]),
    /Emergency goalkeeper/,
  );
  const reserve = m.selection.away.bench.find((p) => p.role === "GK");
  const change = {
    slot: 1,
    outId: restored.players[12].externalId,
    inId: reserve.id,
  };
  const state = applySubstitutions(restored, [change]);
  assert.equal(state.counts[1], 1);
  assert.equal(state.windows[1], 1);
  const updated = captureMatch(restored);
  const resumed = restoreMatch(penaltyScenario({ userTeam: 1 }), updated);
  assert.equal(resumed.players[12].externalId, reserve.id);
  assert.equal(resumed.players[12].gk, true);
  assert.equal(resumed.penalty.keeperId, 12);
  assert.equal(resumed.players[11].sentOff, true);
  updated.cards = [];
  assert.throws(() => validateMatchSave(updated));
  restored.setHalf(2);
  restored.reset(1);
  assert.equal(restored.players[12].x, -49);
  assert.equal(restored.players.filter((p) => !p.sentOff).length, 21);
  save.restart.keeperId = 13;
  assert.throws(() => validateMatchSave(save));
});
test("regulation yellow counts immediately in extra time and survives reload", () => {
  const m = penaltyScenario({ userTeam: 1 });
  m.selection.ucl = {
    stage: "extra-time",
    regulationBookings: [m.players[12].externalId],
  };
  foul(m);
  assert.equal(m.cards[0].second, true);
  assert.ok(m.players[12].sentOff);
  validateMatchSave(captureMatch(m));
});
