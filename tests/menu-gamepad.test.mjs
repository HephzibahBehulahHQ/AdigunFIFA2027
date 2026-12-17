import test from "node:test";
import assert from "node:assert/strict";
import { menuGamepad } from "../football/src/menu-gamepad.js";
const pad = (buttons = [], axes = [0, 0]) => ({
  buttons: Array.from({ length: 17 }, (_, i) => ({
    pressed: buttons.includes(i),
  })),
  axes,
});
test("D-pad maps navigation and select changes without triggering gameplay actions", () => {
  for (const [button, command] of [
    [12, "previous"],
    [13, "next"],
    [14, "decrement"],
    [15, "increment"],
  ])
    assert.deepEqual(menuGamepad(pad([button])).commands, [command]);
  assert.deepEqual(menuGamepad(pad([2, 4, 5, 7])).commands, []);
});
test("held navigation repeats by elapsed time and neutral resets immediately", () => {
  const first = menuGamepad(pad([13]), {}, {}, 1000);
  assert.deepEqual(first.commands, ["next"]);
  assert.deepEqual(menuGamepad(pad([13]), {}, first.state, 1179).commands, []);
  assert.deepEqual(menuGamepad(pad([13]), {}, first.state, 1180).commands, [
    "next",
  ]);
  const neutral = menuGamepad(pad(), {}, first.state, 1200);
  assert.deepEqual(menuGamepad(pad([13]), {}, neutral.state, 1201).commands, [
    "next",
  ]);
});
test("analog dead zone, dominant direction and direction changes are stable", () => {
  assert.deepEqual(menuGamepad(pad([], [0.5, 0.4])).commands, []);
  const down = menuGamepad(pad([], [0.6, 0.9]), {}, {}, 1000);
  assert.deepEqual(down.commands, ["next"]);
  assert.deepEqual(
    menuGamepad(pad([], [-0.9, 0.2]), {}, down.state, 1001).commands,
    ["decrement"],
  );
  assert.deepEqual(menuGamepad(pad([], [0, -0.9])).commands, ["previous"]);
});
test("confirm is edge-triggered and Back wins when both buttons are pressed", () => {
  assert.deepEqual(menuGamepad(pad([0])).commands, ["confirm"]);
  assert.deepEqual(menuGamepad(pad([0]), { 0: true }).commands, []);
  assert.deepEqual(menuGamepad(pad([0, 1])).commands, ["back"]);
  assert.deepEqual(menuGamepad(pad([1]), { 1: true }).commands, []);
});
