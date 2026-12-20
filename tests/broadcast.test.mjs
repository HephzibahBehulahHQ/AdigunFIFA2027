import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { broadcastView } from "../football/src/broadcast.js";

test("broadcast framing keeps corner kicks and aerial passes in view on both layouts", () => {
  for (const aspect of [390 / 844, 1, 16 / 9])
    for (const x of [-52.5, 0, 52.5])
      for (const z of [-34, 0, 34])
        for (const y of [0.11, 8]) {
          const portrait = aspect < 0.75;
          const ball = { x, y, z, vx: y > 1 ? 24 : 0, vz: 0 };
          const { eye, target } = broadcastView(ball, portrait);
          const camera = new PerspectiveCamera(47, aspect, 0.1, 350);
          camera.position.set(...eye);
          if (portrait) camera.up.set(1, 0, 0);
          camera.lookAt(...target);
          camera.updateMatrixWorld();
          const screen = new Vector3(x, y, z).project(camera);
          assert.ok(
            Math.abs(screen.x) < 0.9 &&
              Math.abs(screen.y) < 0.9 &&
              Math.abs(screen.z) < 1,
            JSON.stringify({ aspect, ball, screen }),
          );
        }
});
