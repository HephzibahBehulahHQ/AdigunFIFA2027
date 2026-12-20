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
