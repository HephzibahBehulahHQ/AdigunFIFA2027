import { test } from "node:test";
import assert from "node:assert/strict";
import { stride } from "../football/src/stride.js";
test("stride responds to sprinting and body height but remains bounded on restarts", () => {
  assert.equal(stride(0, 1.8).cycles, 0);
  assert.ok(stride(10, 1.8).cycles > stride(6.8, 1.8).cycles);
  assert.ok(stride(6.8, 1.7).cycles > stride(6.8, 1.9).cycles);
  assert.ok(stride(1000, 1.8).cycles < 2.5);
});
test("small speed fluctuations do not restart a walk to jog transition", () => {
  for (const clip of ["Walk_Loop", "Jog_Fwd_Loop"])
    assert.equal(stride(2.45, 1.8, clip).clip, clip);
});
