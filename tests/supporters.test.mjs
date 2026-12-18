import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  supporterPositions,
  validateSupporterManifest,
} from "../football/src/supporter-layout.js";

test("supporters occupy all four stands with grounded rows and face the pitch", () => {
  const positions = supporterPositions();
  assert.equal(positions.length, 3600);
  assert.equal(new Set(positions.map((p) => p.facing)).size, 4);
  assert.equal(new Set(positions.map((p) => p.y)).size, 9);
  assert.equal(
    new Set(positions.map((p) => [p.x, p.y, p.z].join())).size,
    3600,
  );
  for (const p of positions) {
    assert.ok(Math.abs(p.x) >= 59 || Math.abs(p.z) >= 39);
    assert.ok(p.y >= 1.45 && p.y <= 9.05 + 1e-6);
    assert.ok(Math.sin(p.facing) * -p.x + Math.cos(p.facing) * -p.z > 0);
  }
});

test("all crowd poses and directional frames have pinned provenance and exact distributed atlas bytes", () => {
  const manifest = validateSupporterManifest(
    JSON.parse(
      readFileSync("public/football/supporters/manifest.json", "utf8"),
    ),
  );
  const atlas = readFileSync("public/football/supporters/supporters.png");
  assert.equal(atlas.length, manifest.atlas.bytes);
  assert.equal(
    createHash("sha256").update(atlas).digest("hex"),
    manifest.atlas.sha256,
  );
  assert.equal(
    manifest.sourceCommit,
    "0943055db6ec570bcef9f2c8b41c9e5467c808f9",
  );
  for (let actor = 0; actor < 4; actor++) {
    const frames = manifest.frames.slice(actor * 8, actor * 8 + 8);
    assert.equal(new Set(frames.map((f) => f.actor)).size, 1);
    assert.deepEqual(
      frames.map((f) => f.viewDegrees),
      [0, 90, 180, 270, 0, 90, 180, 270],
    );
  }
  assert.match(
    readFileSync("public/licenses/rocketbox-supporters.txt", "utf8"),
    /Copyright \(c\) 2020 Microsoft/,
  );
});

test("unlicensed, corrupt or incomplete supporter sets cannot replace the fallback", () => {
  for (const change of [
    (v) => {
      v.license = "Unknown";
    },
    (v) => {
      v.frames.pop();
    },
    (v) => {
      v.frames[0].viewDegrees = 360;
    },
    (v) => {
      v.atlas.file = "https://example.org/unverified.png";
    },
    (v) => {
      v.atlas.sha256 = "missing";
    },
    (v) => {
      v.sourceFiles[0].path = "../private";
    },
  ]) {
    const value = JSON.parse(
      readFileSync("public/football/supporters/manifest.json", "utf8"),
    );
    change(value);
    assert.throws(() => validateSupporterManifest(value));
  }
});
