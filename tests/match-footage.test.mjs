import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

test("real opening footage preserves its own-work licence, source and adapted file hashes", () => {
  const root = "public/football/footage/";
  const source = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  assert.equal(source.license, "CC BY-SA 4.0");
  assert.equal(source.sourceRevision, 1008190321);
  assert.equal(source.date, "2023-03-13");
  assert.equal(
    source.sourceSha256,
    "cba86a3ba53b395b361a72704607d74c8e16d1fc9fba3d91d1f599b518d10ca3",
  );
  assert.match(
    source.sourcePage,
    /^https:\/\/commons.wikimedia.org\/wiki\/File:Samsunspor-Band/,
  );
  assert.equal(Object.keys(source.files).length, 2);
  for (const [name, expected] of Object.entries(source.files)) {
    assert.match(name, /^samsunspor-bandirmaspor-2023\.(mp4|jpg)$/);
    const bytes = readFileSync(root + name);
    assert.equal(bytes.length, expected.bytes);
    assert.ok(bytes.length < 25 * 1024 * 1024);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      expected.sha256,
    );
  }
  const credits = readFileSync("public/licenses/match-footage.html", "utf8");
  assert.ok(credits.includes(source.author));
  assert.ok(credits.includes(source.licenseUrl));
  assert.match(credits, /audio removed/);
  assert.match(credits, /not ADIGUN gameplay or a live broadcast/);
});
