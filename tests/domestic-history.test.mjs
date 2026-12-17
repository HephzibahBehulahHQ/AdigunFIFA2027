import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateHistory, historyMatches } from "../src/real-world/history.js";
const archives = Object.fromEntries(
  ["en.1", "de.1", "es.1", "it.1", "fr.1"].map((id) => [
    id,
    JSON.parse(
      readFileSync(
        new URL(`../public/football/history/${id}.json`, import.meta.url),
        "utf8",
      ),
    ),
  ]),
);
test("domestic archives retain 25,712 scored records with pinned season provenance", () => {
  let total = 0;
  for (const archive of Object.values(archives)) {
    validateHistory(archive);
    total += archive.matches.length;
    assert.equal(
      archive.source.commit,
      "254520874b77d916d77ce64888e7889963b4efc6",
    );
    assert.ok(
      archive.source.files.every(
        (f) =>
          /^[a-f0-9]{64}$/.test(f.sha256) &&
          f.url.includes(archive.source.commit),
      ),
    );
    assert.equal(
      archive.source.files.reduce((n, f) => n + f.completedMatches, 0),
      archive.matches.length,
    );
    for (const m of archive.matches) {
      assert.equal(m.competition, archive.competition);
      assert.ok(
        [
          Number(m.season.slice(0, 4)),
          Number(m.season.slice(0, 4)) + 1,
        ].includes(m.year),
      );
      assert.ok(m.date <= new Date().toISOString().slice(0, 10));
    }
  }
  assert.equal(total, 25712);
});
test("known club results preserve published home-away order and scores", () => {
  for (const [league, date, home, away, score] of [
    ["en.1", "2011-08-28", "Manchester United", "Arsenal FC", [8, 2]],
    ["de.1", "2024-05-18", "Bayer 04 Leverkusen", "FC Augsburg", [2, 1]],
    ["es.1", "2017-04-23", "Real Madrid", "FC Barcelona", [2, 3]],
    ["it.1", "2018-04-22", "Juventus", "SSC Napoli", [0, 1]],
    ["fr.1", "2023-03-19", "Paris Saint-Germain", "Stade Rennais", [0, 2]],
  ]) {
    const record = archives[league].matches.find(
      (m) => m.date === date && m.home === home && m.away === away,
    );
    assert.ok(record);
    assert.deepEqual(record.score.fullTime, score);
    assert.equal(record.score.penalties, null);
  }
});
test("club search and season search do not mix competitions or fabricate venues", () => {
  const a = archives["en.1"];
  assert.ok(historyMatches(a, 2011, "Arsenal").length > 20);
  assert.equal(historyMatches(a, 2011, "Real Madrid").length, 0);
  const season = historyMatches(a, "", "2015-16");
  assert.equal(season.length, 380);
  assert.ok(season.every((m) => m.season === "2015-16"));
  assert.ok(a.matches.some((m) => m.venue === null));
});
