import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { normalizeRoster } from "../server/football-provider.mjs";
import {
  playerHeight,
  fitPlayerHeight,
} from "../football/src/player-height.js";
test("explicit source inches convert to centimetres while unknown units stay absent", () => {
  const raw = {
    team: { id: "359" },
    athletes: [
      {
        id: "169532",
        displayName: "Kepa Arrizabalaga",
        height: 74,
        displayHeight: `6' 2"`,
      },
      {
        id: "196176",
        displayName: "David Raya",
        height: 72,
        displayHeight: `6' 0"`,
      },
      {
        id: "1",
        displayName: "Missing measurement",
        height: 190,
        displayHeight: "190 cm",
      },
    ],
  };
  const r = normalizeRoster(raw, "359", "eng.1");
  assert.deepEqual(
    r.players.map((p) => p.heightCm),
    [188, 182.9, null],
  );
});
test("render height resolves by sourced athlete identity including substitutes, not shirt slot", () => {
  const selection = {
    home: {
      lineup: [{ id: "10", heightCm: 188 }],
      bench: [{ id: "11", heightCm: 172 }],
    },
    away: { lineup: [] },
  };
  assert.equal(playerHeight(selection, { team: 0, externalId: "10" }), 1.88);
  assert.equal(playerHeight(selection, { team: 0, externalId: "11" }), 1.72);
  for (const height of [0, 500, NaN, "188", null]) {
    selection.home.lineup[0].heightCm = height;
    assert.equal(playerHeight(selection, { team: 0, externalId: "10" }), null);
  }
  assert.equal(playerHeight(selection, { team: 1, externalId: "11" }), null);
});
test("fitting height preserves proportions, grounds feet and resets after a missing-height substitute", () => {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 0.3));
  mesh.position.y = 0.8;
  root.add(mesh);
  const base = { height: 2, bottom: -0.2, scale: root.scale.clone() };
  fitPlayerHeight(root, base, 1.8);
  const bounds = new THREE.Box3().setFromObject(root);
  assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).y - 1.8) < 1e-6);
  assert.ok(Math.abs(bounds.min.y) < 1e-6);
  assert.equal(root.scale.x, root.scale.y);
  fitPlayerHeight(root, base, null);
  assert.equal(root.scale.y, 1);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(root).min.y) < 1e-6);
  mesh.geometry.dispose();
  mesh.material.dispose();
});
