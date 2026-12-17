import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
test("CC0 turf source snapshots preserve original JPEG bytes and hashes", () => {
  const root = new URL("../public/football/materials/turf/", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("manifest.json", root)));
  assert.equal(manifest.source.license, "CC0-1.0");
  assert.equal(manifest.source.url, "https://ambientcg.com/view?id=Grass005");
  let bytes = 0;
  for (const [key, asset] of Object.entries(manifest.maps)) {
    const data = readFileSync(new URL(asset.file, root));
    assert.equal(asset.file, key + ".jpg");
    assert.equal(data.readUInt16BE(0), 0xffd8);
    assert.equal(data.length, asset.bytes);
    assert.equal(createHash("sha256").update(data).digest("hex"), asset.sha256);
    assert.match(asset.sourceUrl, /Grass005_SQ_/);
    assert.equal(asset.width, 2048);
    assert.equal(asset.height, 2048);
    bytes += data.length;
  }
  assert.equal(Object.keys(manifest.maps).length, 3);
  assert.ok(bytes < 10000000);
});
