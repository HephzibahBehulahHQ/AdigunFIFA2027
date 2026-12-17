import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  validateHistory,
  historyMatches,
  historyScore,
} from "../src/real-world/history.js";
const archive = JSON.parse(
  readFileSync(
    new URL("../public/football/history/worldcups.json", import.meta.url),
    "utf8",
  ),
);
test("the source-backed archive contains six completed editions and 424 distinct match records", () => {
  validateHistory(archive);
  for (const year of [2006, 2010, 2014, 2018, 2022])
    assert.equal(historyMatches(archive, year).length, 64);
  assert.equal(historyMatches(archive, 2026).length, 104);
  assert.equal(archive.matches.length, 424);
  assert.equal(archive.source.files.length, 6);
  assert.ok(
    archive.source.files.every(
      (f) =>
        /^[a-f0-9]{64}$/.test(f.sha256) &&
        f.url.includes(archive.source.commit),
    ),
  );
});
test("historical final scores preserve extra time and shootouts separately from 90-minute results", () => {
  const final = (year) =>
    historyMatches(archive, year).find((m) => m.round === "Final");
  assert.equal(final(2006).home, "Italy");
  assert.equal(
    historyScore(final(2006)),
    "1 – 1 after extra time · penalties 5 – 3",
  );
  assert.equal(historyScore(final(2010)), "0 – 1 after extra time");
  assert.deepEqual(final(2022).score.fullTime, [2, 2]);
  assert.equal(
    historyScore(final(2022)),
    "3 – 3 after extra time · penalties 4 – 2",
  );
  assert.equal(final(2026).home, "Spain");
  assert.equal(historyScore(final(2026)), "1 – 0 after extra time");
});
test("archive search combines year and country/venue filters without changing the source records", () => {
  const before = JSON.stringify(archive);
  const matches = historyMatches(archive, 2022, "  argentina  ");
  assert.equal(matches.length, 7);
  assert.ok(
    matches.every((m) => m.home === "Argentina" || m.away === "Argentina"),
  );
  assert.ok(historyMatches(archive, "", "Lusail").length > 1);
  assert.equal(historyMatches(archive, 2006, "no such country").length, 0);
  assert.equal(JSON.stringify(archive), before);
});
test("invalid, duplicate or unscored historical records fail rather than displaying fabricated results", () => {
  for (const mutate of [
    (a) => a.matches.push(a.matches[0]),
    (a) => (a.matches[0].score.fullTime = null),
    (a) => (a.matches[0].date = "2006-02-31"),
    (a) => (a.matches[0].score.penalties = [4, -1]),
  ]) {
    const invalid = structuredClone(archive);
    mutate(invalid);
    assert.throws(() => validateHistory(invalid), /invalid/);
  }
});
