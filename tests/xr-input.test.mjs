import test from "node:test";
import assert from "node:assert/strict";
import { readXRInput } from "../football/src/xr-input.js";
const hand = (handedness, buttons = [], axes = [0, 0, 0, 0]) => ({
  handedness,
  gamepad: {
    buttons: Array.from({ length: 6 }, (_, i) => ({
      pressed: buttons.includes(i),
    })),
    axes,
  },
});
test("XR input keeps source tracking hands separate and reads xr-standard thumbsticks", () => {
  const r = readXRInput([
    hand("left", [1], [0, 0, 0.6, -0.8]),
    hand("right", [0, 1]),
  ]);
  assert.equal(r.x, 0.6);
  assert.equal(r.z, -0.8);
  assert.equal(r.sprint, true);
  assert.equal(r.shooting, true);
  assert.deepEqual(r.actions, ["pass"]);
});
test("XR actions use button edges so a held pass does not repeat", () => {
  const sources = [hand("left", [0, 4]), hand("right", [1, 4])],
    first = readXRInput(sources);
  assert.deepEqual(first.actions, ["switch", "lob", "pass", "through"]);
  assert.deepEqual(readXRInput(sources, first.state).actions, []);
});
test("pause prevents simultaneous gameplay commands and a paused exit wins over resume", () => {
  assert.deepEqual(
    readXRInput([hand("left", [5]), hand("right", [1, 4])]).actions,
    ["pause"],
  );
  const paused = readXRInput([hand("left", [5]), hand("right", [5])], {}, true);
  assert.deepEqual(paused.actions, ["exit"]);
  assert.deepEqual(readXRInput([hand("right", [1, 4])], {}, true).actions, []);
});
test("snap turns require a neutral release and do not turn while paused", () => {
  const first = readXRInput([hand("right", [], [0, 0, 0.9, 0])]);
  assert.equal(first.turn, 1);
  const held = readXRInput([hand("right", [], [0, 0, 0.5, 0])], first.state);
  assert.equal(held.turn, 0);
  const neutral = readXRInput([hand("right", [], [0, 0, 0.2, 0])], held.state);
  assert.equal(
    readXRInput([hand("right", [], [0, 0, -0.9, 0])], neutral.state).turn,
    -1,
  );
  assert.equal(
    readXRInput([hand("right", [], [0, 0, 0.9, 0])], {}, true).turn,
    0,
  );
});
test("missing controllers, gaze-only sources and malformed axes cannot corrupt player coordinates", () => {
  assert.equal(readXRInput([]).x, 0);
  assert.equal(
    readXRInput([{ handedness: "none" }, { handedness: "left" }]).shooting,
    false,
  );
  const r = readXRInput([hand("left", [], [Infinity, NaN])]);
  assert.equal(r.x, 0);
  assert.equal(r.z, 0);
  const clamped = readXRInput([hand("left", [], [5, -8])]);
  assert.equal(clamped.x, 1);
  assert.equal(clamped.z, -1);
});

test("xr-standard secondary buttons and generic controller clicks provide pause and exit", () => {
  assert.deepEqual(readXRInput([hand("right", [5])]).actions, ["tackle"]);
  for (const length of [4, 3]) {
    const index = length === 4 ? 3 : 2,
      left = hand("left", [index]),
      right = hand("right", [index]);
    left.gamepad.buttons = left.gamepad.buttons.slice(0, length);
    right.gamepad.buttons = right.gamepad.buttons.slice(0, length);
    assert.deepEqual(readXRInput([left]).actions, ["pause"]);
    assert.deepEqual(readXRInput([right], {}, true).actions, ["exit"]);
  }
});
