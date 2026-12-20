import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { kitPalette, matchKitPalettes } from "../football/src/kit-palettes.js";
const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/national-kit-match.json", import.meta.url)),
);
test("current national kits match actual calendar seasons and source competitions", () => {
  const [nigeria, england] = matchKitPalettes(fixture);
  assert.equal(nigeria.shirt, "#9FE773");
  assert.equal(nigeria.shorts, "#009B68");
  assert.equal(nigeria.season, "2026");
  assert.equal(england.variant, "away");
  assert.equal(england.shirt, "#FE080A");
  assert.equal(nigeria.source.revision, 1392236429);
  assert.equal(Object.keys(nigeria.patterns).length, 4);
  const european = { ...fixture, home: { id: "478" }, away: { id: "481" } };
  assert.equal(kitPalette(european, 0).shirt, "#17367F");
  assert.equal(kitPalette(european, 1, "away").shirt, "#DD42AA");
});
test("national uniforms never leak into historical, future, club or ambiguous cycle selections", () => {
  for (const season of [
    "2025 International Friendly",
    "2027 International Friendly",
    "2026-27 season",
    "2025 and 2026",
  ])
    assert.equal(
      kitPalette({ ...fixture, seasons: [season, season] }, 0),
      null,
    );
  for (const id of ["eng.1", "uefa.champions", "fifa.cwc"])
    assert.equal(kitPalette({ ...fixture, competition: { id } }, 0), null);
  assert.equal(
    kitPalette({ ...fixture, competition: { id: "fifa.worldq.caf" } }, 0)
      .season,
    "2026",
  );
});
test("national kit imports read the primary infobox, retain blank fields and ignore historical examples", () => {
  const text =
    "{{Infobox national football team\n|other={{nested|a=b}}\n|body1 = \n|shorts1 = 009B68\n|pattern_b1 = _nga26h\n}}\n{{Football kit\n|body1 = ABCDEF\n|shorts1 = FFFFFF\n}}";
  const result = JSON.parse(
    execFileSync(
      "python",
      [
        "-c",
        "import json,sys;from scripts.kit_source_fields import kit_fields;print(json.dumps(kit_fields(json.load(sys.stdin),True)))",
      ],
      { input: JSON.stringify(text), encoding: "utf8" },
    ),
  );
  assert.equal(result.body1, "");
  assert.equal(result.shorts1, "009B68");
  assert.equal(result.pattern_b1, "_nga26h");
});
