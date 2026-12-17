import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { kitPalette, matchKitPalettes } from "../football/src/kit-palettes.js";
const selection = JSON.parse(
  readFileSync(new URL("./fixtures/real-match.json", import.meta.url), "utf8"),
);
const catalogue = JSON.parse(
  readFileSync(
    new URL("../football/data/kit-palettes.json", import.meta.url),
    "utf8",
  ),
);
test("Arsenal outfield colours come from the matching season rather than its blue brand accent", () => {
  const kit = kitPalette(selection, 0);
  assert.equal(kit.season, "2026-27");
  assert.equal(kit.shirt, "#F00000");
  assert.equal(kit.leftSleeve, "#FFFFFF");
  assert.equal(kit.rightSleeve, "#FFFFFF");
  assert.equal(kit.shorts, "#FFFFFF");
  assert.equal(kit.socks, "#F00000");
  assert.notEqual(kit.shorts, selection.home.alternateColor);
  assert.match(kit.source.url, /oldid=1392092308/);
});
test("unknown seasons, unavailable variants and unsupported clubs never claim a verified kit", () => {
  const old = structuredClone(selection);
  old.seasons[0] = "2025-26 English Premier League";
  assert.equal(kitPalette(old, 0), null);
  delete old.seasons;
  assert.equal(kitPalette(old, 0), null);
  const missing = structuredClone(selection);
  missing.home.id = "357";
  assert.equal(kitPalette(missing, 0), null);
  assert.equal(kitPalette(selection, 0, "invented"), null);
  assert.ok(kitPalette(selection, 0, "away"));
});
test("licensed pattern snapshots preserve actual PNG bytes and source hashes", () => {
  let count = 0;
  for (const record of catalogue.records)
    for (const kit of Object.values(record.kits)) {
      for (const key of [
        "shirt",
        "leftSleeve",
        "rightSleeve",
        "shorts",
        "socks",
      ])
        assert.match(kit[key], /^#[a-fA-F0-9]{6}$/);
      for (const asset of Object.values(kit.patterns || {})) {
        assert.match(asset.license, /CC0|CC BY|CC-BY|Public domain|PD-/);
        assert.ok(!/NC|ND/.test(asset.license));
        const bytes = Buffer.from(asset.dataUrl.split(",")[1], "base64");
        assert.equal(bytes.subarray(1, 4).toString(), "PNG");
        assert.equal(
          createHash("sha256").update(bytes).digest("hex"),
          asset.sha256,
        );
        assert.ok(asset.page && asset.artist);
        count++;
      }
    }
  assert.ok(count > 100);
  assert.equal(catalogue.coverage.teamsWithPalettes, 19);
});

test("matching red base shirts select a sourced change strip without recolouring", () => {
  const match = structuredClone(selection);
  match.away.id = "364";
  const [home, away] = matchKitPalettes(match);
  assert.equal(home.variant, "home");
  assert.equal(away.variant, "away");
  assert.equal(away.shirt, "#FFFFFF");
  assert.deepEqual(away, kitPalette(match, 1, "away"));
});
test("distinct default shirts stay home and missing source records stay absent", () => {
  assert.deepEqual(
    matchKitPalettes(selection).map((k) => k.variant),
    ["home", "home"],
  );
  const missing = structuredClone(selection);
  missing.seasons = ["2025-26", "2025-26"];
  assert.deepEqual(matchKitPalettes(missing), [null, null]);
});
test("a sourced away strip can replace an unavailable home record", () => {
  const match = structuredClone(selection);
  match.away.id = "373";
  assert.equal(kitPalette(match, 1), null);
  assert.equal(matchKitPalettes(match)[1].variant, "away");
});

test("the same sourced club-season palette remains available in Champions League games", () => {
  const european = structuredClone(selection);
  european.competition.id = "uefa.champions";
  european.seasons = [
    "2026-27 UEFA Champions League",
    "2026-27 UEFA Champions League",
  ];
  const arsenal = kitPalette(european, 0);
  assert.equal(arsenal.shorts, "#FFFFFF");
  assert.equal(arsenal.sourceCompetition, "eng.1");
  assert.equal(arsenal.source.url, kitPalette(selection, 0).source.url);
});
