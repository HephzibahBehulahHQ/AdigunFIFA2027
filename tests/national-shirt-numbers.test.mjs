import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizeRoster,
  chooseLineup,
  createFootballProvider,
} from "../server/football-provider.mjs";
import {
  recentNationalMatches,
  addVerifiedShirtNumbers,
} from "../server/national-shirt-numbers.mjs";
const f = JSON.parse(
  readFileSync(
    new URL("./fixtures/national-number-sources.json", import.meta.url),
  ),
);
const now = Date.parse("2026-12-18T12:00Z");
const roster = () => normalizeRoster(f.rawRoster, "657", "fifa.friendly");
test("completed source fixtures are current, team-specific, newest first and bounded to three", () => {
  const events = recentNationalMatches(f.schedule, "657", 2026, now);
  assert.equal(events.length, 3);
  assert.equal(events[0].id, "401917360");
  assert.deepEqual(recentNationalMatches(f.schedule, "999999", 2026, now), []);
  assert.deepEqual(recentNationalMatches(f.schedule, "657", 2027, now), []);
  assert.ok(events.every((e) => Date.parse(e.date) <= now));
});
test("missing national numbers come only from matching real players in verified country appearances", () => {
  const original = roster();
  assert.throws(() => chooseLineup(original), /numbered/);
  let result = original;
  for (const event of recentNationalMatches(f.schedule, "657", 2026, now))
    result = addVerifiedShirtNumbers(
      result,
      f.matches.find((s) => s.header.id === event.id),
      event,
      "657",
      now,
    );
  const lineup = chooseLineup(result);
  assert.equal(lineup.length, 11);
  assert.equal(new Set(lineup.map((p) => p.number)).size, 11);
  assert.deepEqual(
    result.players.map((p) => [p.id, p.name, p.role]),
    original.players.map((p) => [p.id, p.name, p.role]),
  );
  for (const p of result.players) {
    const old = original.players.find((x) => x.id === p.id);
    if (old.number !== null) {
      assert.equal(p.number, old.number);
      continue;
    }
    if (p.number === null) continue;
    const match = f.matches.find((s) => s.header.id === p.numberSource.eventId);
    const row = match.rosters
      .find((t) => t.team.id === "657")
      .roster.find((r) => r.athlete.id === p.id);
    assert.equal(p.number, Number(row.jersey));
    assert.equal(p.numberSource.teamId, "657");
    assert.ok(
      p.numberSource.url.startsWith("https://www.espn.com/soccer/match/"),
    );
  }
  assert.equal(original.players.filter((p) => p.numberSource).length, 0);
});
test("wrong matches, wrong countries, future evidence and duplicate shirt records cannot enrich a roster", () => {
  const original = roster(),
    event = recentNationalMatches(f.schedule, "657", 2026, now)[0],
    summary = f.matches.find((s) => s.header.id === event.id);
  assert.equal(
    addVerifiedShirtNumbers(
      original,
      summary,
      { ...event, id: "123" },
      "657",
      now,
    ),
    original,
  );
  assert.equal(
    addVerifiedShirtNumbers(original, summary, event, "448", now),
    original,
  );
  assert.equal(
    addVerifiedShirtNumbers(
      original,
      summary,
      event,
      "657",
      Date.parse("2026-01-01"),
    ),
    original,
  );
  const bad = structuredClone(summary),
    rows = bad.rosters.find((r) => r.team.id === "657").roster;
  rows[1].jersey = rows[0].jersey;
  assert.equal(
    addVerifiedShirtNumbers(original, bad, event, "657", now),
    original,
  );
});
test("friendly provider returns actual numbered squads and retains its roster if optional evidence is unavailable", async () => {
  const calls = [];
  const fetcher = async (url) => {
    const u = new URL(url);
    calls.push(u.pathname + u.search);
    let data;
    if (u.pathname.endsWith("/roster")) data = f.rawRoster;
    else if (u.pathname.endsWith("/schedule")) data = f.schedule;
    else if (u.pathname.endsWith("/summary"))
      data = f.matches.find((s) => s.header.id === u.searchParams.get("event"));
    else throw Error("Unexpected upstream route");
    return new Response(JSON.stringify(data), { status: 200 });
  };
  const provider = createFootballProvider(fetcher);
  const result = await provider.read("roster", {
    league: "fifa.friendly",
    team: "657",
  });
  assert.equal(chooseLineup(result.data).length, 11);
  assert.ok(calls.length <= 5);
  assert.equal(result.source, "ESPN public football data");
  const unavailable = createFootballProvider(async (url) => {
    if (new URL(url).pathname.endsWith("/roster"))
      return new Response(JSON.stringify(f.rawRoster));
    return new Response("{}", { status: 503 });
  });
  const partial = await unavailable.read("roster", {
    league: "fifa.friendly",
    team: "657",
  });
  assert.deepEqual(partial.data.players, roster().players);
  assert.throws(() => chooseLineup(partial.data), /numbered/);
});

test("Nigeria 4-4-2 reserves the shared number 2 for the fourth midfielder", () => {
  const { rosters } = JSON.parse(
    readFileSync(
      new URL("./fixtures/national-api-recordings.json", import.meta.url),
    ),
  );
  const squad = rosters["657"].data;
  const xi = chooseLineup(squad, "4-4-2");
  assert.equal(new Set(xi.map((p) => p.number)).size, 11);
  assert.equal(xi.find((p) => p.number === 2).role, "MID");
  assert.ok(xi.every((p) => squad.players.includes(p)));
  assert.throws(() => chooseLineup(squad, "3-5-2"), /5 numbered MID/);
});
