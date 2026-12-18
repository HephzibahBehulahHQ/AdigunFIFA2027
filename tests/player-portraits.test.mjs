import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { validatePortraits } from "../src/real-world/player-portraits.js";
const root = new URL("../public/football/portraits/", import.meta.url);
const catalogue = JSON.parse(
  readFileSync(new URL("manifest.json", root), "utf8"),
);
test("licensed portraits identify actual sourced roster players and preserve verified photographic bytes", () => {
  validatePortraits(catalogue);
  const fixtures = ["real-match.json", "european-kit-match.json"].map((f) =>
    JSON.parse(
      readFileSync(new URL("./fixtures/" + f, import.meta.url), "utf8"),
    ),
  );
  const players = fixtures.flatMap((m) =>
    [m.home, m.away].flatMap((t) => [...t.lineup, ...(t.bench || [])]),
  );
  assert.equal(catalogue.players.length, 9);
  for (const p of catalogue.players) {
    assert.ok(
      players.some((v) => v.id === p.id && v.name === p.name),
      p.name + " must match a sourced identity",
    );
    const bytes = readFileSync(new URL(p.image.file, root));
    assert.equal(bytes.length, p.image.bytes);
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      p.image.sha256,
    );
    assert.ok(!/NC|ND/.test(p.source.license));
  }
});
test("portrait catalogue rejects duplicate or unsafe identity, image and rights data", () => {
  for (const mutate of [
    (v) => v.players.push(v.players[0]),
    (v) => (v.players[0].id = 142200),
    (v) => (v.players[0].image.file = "../other.webp"),
    (v) => (v.players[0].image.sha256 = "bad"),
    (v) => (v.players[0].source.license = "All rights reserved"),
    (v) => (v.players[0].source.author = ""),
    (v) => (v.players[0].source.url = "https://unverified.example/face.jpg"),
    (v) => (v.players[0].image.width = 1),
  ]) {
    const changed = structuredClone(catalogue);
    mutate(changed);
    assert.throws(() => validatePortraits(changed));
  }
});
test("photograph adaptations retain source dates, bounded crops and visible source credits", () => {
  const credits = readFileSync(
    new URL("../public/licenses/player-portraits.md", import.meta.url),
    "utf8",
  );
  for (const p of catalogue.players) {
    const [x0, y0, x1, y1] = p.crop;
    assert.ok(
      x0 >= 0 &&
        y0 >= 0 &&
        x1 > x0 &&
        y1 > y0 &&
        x1 <= p.source.width &&
        y1 <= p.source.height,
    );
    assert.ok(p.source.date);
    assert.ok(credits.includes(p.name));
    assert.ok(credits.includes(p.source.author));
    assert.ok(credits.includes(p.image.sha256));
    assert.ok(credits.includes("oldid=" + p.source.revision));
  }
  assert.match(catalogue.scope, /not 3D/);
  assert.match(catalogue.adaptation, /No generated faces/);
});
