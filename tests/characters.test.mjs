import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const manifest = JSON.parse(
  readFileSync(
    new URL("../public/football/characters/manifest.json", import.meta.url),
    "utf8",
  ),
);
for (const model of manifest.models)
  test(`actual football rig integrity and clothing: ${model.file}`, () => {
    const bytes = readFileSync(
      new URL("../public/football/characters/" + model.file, import.meta.url),
    );
    assert.equal(bytes.length, model.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      model.sha256,
    );
    assert.equal(bytes.toString("ascii", 0, 4), "glTF");
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const data = JSON.parse(
      bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
    );
    assert.equal(data.skins[0].joints.length, 65);
    assert.deepEqual(
      data.animations.map((a) => a.name),
      ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop"],
    );
    for (const name of [
      "Football_Jersey",
      "Football_Shorts",
      "Football_Socks",
      "Football_Boots",
    ])
      assert.ok(data.materials.some((m) => m.name === name));
    assert.ok(
      !data.materials.some((m) => /Trousers|Adigun_Shirt/.test(m.name)),
    );
    assert.ok([...data.images, ...data.buffers].every((r) => !r.uri));
    const triangles = data.meshes
      .flatMap((m) => m.primitives)
      .reduce((n, p) => n + data.accessors[p.indices].count / 3, 0);
    assert.equal(triangles, model.triangles);
  });
test("compact football asset has fewer triangles and bytes than the standard asset", () => {
  const [standard, mobile] = manifest.models;
  assert.ok(mobile.bytes < standard.bytes);
  assert.ok(mobile.triangles < standard.triangles);
  assert.ok(mobile.triangles < 5000);
});
test("CC0 attribution and exact reused motion source remain present", () => {
  assert.equal(manifest.source.license, "CC0-1.0");
  assert.match(
    readFileSync(
      new URL("../public/licenses/quaternius-characters.txt", import.meta.url),
      "utf8",
    ),
    /CC0 1.0 Universal/,
  );
  const bytes = readFileSync(
    new URL(
      "../scripts/asset-source/cc0-motion-reference.glb",
      import.meta.url,
    ),
  );
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "97024a94a9a6a3c7d73d65d463d4924561a812ab86cae9b09ee8892b87b8e641",
  );
});
test("the rendered and simulated size-five ball has regulation circumference", async () => {
  const { BALL_RADIUS } = await import("../football/src/match.js");
  assert.ok(
    2 * Math.PI * BALL_RADIUS >= 0.68 && 2 * Math.PI * BALL_RADIUS <= 0.7,
  );
});
test("player body separation prevents intersecting torso positions without altering identity", async () => {
  const { separatePlayers } = await import("../football/src/match.js");
  const players = [
    { id: 0, x: 0, z: 0 },
    { id: 11, x: 0, z: 0 },
  ];
  separatePlayers(players);
  assert.ok(
    Math.hypot(players[0].x - players[1].x, players[0].z - players[1].z) >=
      0.649,
  );
  assert.deepEqual(
    players.map((p) => p.id),
    [0, 11],
  );
});
