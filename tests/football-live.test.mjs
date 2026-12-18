import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  verifyFootballLive,
  waitForFootballLive,
} from "../scripts/check-football-live.mjs";
import { normalizeStandings } from "../server/football-provider.mjs";
const read = (name) =>
  JSON.parse(readFileSync(new URL("./fixtures/" + name, import.meta.url)));
const match = read("real-match.json"),
  table = read("epl-standings.json");
const expected = "b".repeat(40);
function mock({
  marker = expected,
  stale = false,
  wrongRoster = false,
  wrongUefaRoster = false,
} = {}) {
  const calls = [];
  return {
    calls,
    fetcher: async (url, options) => {
      calls.push(url);
      assert.equal(options.redirect, "error");
      const u = new URL(url);
      assert.equal(u.origin, "https://adigunfifa2027.hephzibahbehulah.com");
      let body;
      if (u.pathname.endsWith("/health"))
        body = {
          product: "ADIGUNFIFA2027",
          service: "football-data",
          sourceCommit: expected,
        };
      else {
        let data;
        switch (u.searchParams.get("action")) {
          case "competitions":
            data = [match.competition];
            break;
          case "teams":
            data =
              u.searchParams.get("league") === "uefa.champions"
                ? read("ucl-teams.json").data
                : [match.home, match.away];
            break;
          case "roster":
            if (u.searchParams.get("league") === "uefa.champions") {
              data = read(
                "ucl-roster-" + u.searchParams.get("team") + ".json",
              ).data;
              if (wrongUefaRoster) data.teamId = "1";
              break;
            }
            data = structuredClone(
              read(
                u.searchParams.get("team") === "359"
                  ? "arsenal-roster.json"
                  : "chelsea-roster.json",
              ).data,
            );
            if (wrongRoster) data.teamId = "1";
            break;
          case "scoreboard":
            data = [];
            break;
          case "standings":
            data = normalizeStandings(table.raw);
            break;
          default:
            throw Error("unexpected API request");
        }
        body = {
          source: "ESPN public football data",
          retrievedAt: new Date(
            Date.now() - (stale ? 3600000 : 0),
          ).toISOString(),
          data,
        };
      }
      return new Response(JSON.stringify(body), {
        headers: { "X-Adigun-Source-Commit": marker },
      });
    },
  };
}
test("production verifier exercises canonical health, catalogue, teams, two real squads, scores and tables", async () => {
  const m = mock();
  const result = await verifyFootballLive({ expected, fetcher: m.fetcher });
  assert.equal(result.playableSquads, 2);
  assert.equal(result.concurrentRosterRequests, 6);
  assert.equal(result.standingsGroups, 1);
  assert.equal(m.calls.length, 11);
});
test("production verifier refuses an API from another source commit", async () => {
  const m = mock({ marker: "c".repeat(40) });
  await assert.rejects(
    verifyFootballLive({ expected, fetcher: m.fetcher }),
    /source header/,
  );
  assert.equal(m.calls.length, 1);
});
test("production verifier refuses stale data even when health passes", async () => {
  const m = mock({ stale: true });
  await assert.rejects(
    verifyFootballLive({ expected, fetcher: m.fetcher }),
    /current source provenance/,
  );
});
test("production verifier refuses a squad belonging to another team", async () => {
  const m = mock({ wrongRoster: true });
  await assert.rejects(
    verifyFootballLive({ expected, fetcher: m.fetcher }),
    /another team/,
  );
});
test("production verifier requires an exact source commit before making requests", async () => {
  await assert.rejects(
    verifyFootballLive({
      expected: "main",
      fetcher: () => {
        throw Error("must not request");
      },
    }),
    /exact API source/,
  );
});

test("readiness retries old edge versions then exercises the complete exact-source gate", async () => {
  let clock = 0,
    requests = 0;
  const stale = mock({ marker: "c".repeat(40) }),
    current = mock();
  const result = await waitForFootballLive({
    expected,
    timeoutMs: 12000,
    intervalMs: 5000,
    now: () => clock,
    delay: async (ms) => {
      clock += ms;
    },
    fetcher: (...args) => (++requests <= 2 ? stale : current).fetcher(...args),
  });
  assert.equal(clock, 10000);
  assert.equal(stale.calls.length, 2);
  assert.equal(current.calls.length, 11);
  assert.equal(result.sourceCommit, expected);
  assert.equal(result.playableSquads, 2);
  assert.equal(result.concurrentRosterRequests, 6);
});
test("readiness fails at its retry budget and never accepts stale provenance", async () => {
  let clock = 0;
  const stale = mock({ stale: true });
  await assert.rejects(
    waitForFootballLive({
      expected,
      timeoutMs: 12000,
      intervalMs: 5000,
      now: () => clock,
      delay: async (ms) => {
        clock += ms;
      },
      fetcher: stale.fetcher,
    }),
    /current source provenance/,
  );
  assert.equal(clock, 12000);
  assert.equal(stale.calls.length, 6);
});
test("readiness rejects invalid source or retry budget without making network calls", async () => {
  for (const options of [
    { expected: "main" },
    { expected, timeoutMs: Infinity },
    { expected, intervalMs: 0 },
  ]) {
    await assert.rejects(
      waitForFootballLive({
        ...options,
        fetcher: () => {
          throw Error("must not request");
        },
      }),
      /exact API source|readiness budget/,
    );
  }
});

test("release gate verifies all 36 campaign clubs and both actual opening squads", async () => {
  const pool = JSON.parse(
    readFileSync(
      new URL("../public/football/ucl/2026-27.json", import.meta.url),
      "utf8",
    ),
  );
  const m = mock();
  const result = await verifyFootballLive({
    expected,
    fetcher: m.fetcher,
    campaignPool: pool,
  });
  assert.equal(result.uefaClubs, 36);
  assert.equal(result.uefaPlayableSquads, 2);
  assert.equal(m.calls.length, 14);
  const wrong = mock({ wrongUefaRoster: true });
  await assert.rejects(
    verifyFootballLive({
      expected,
      fetcher: wrong.fetcher,
      campaignPool: pool,
    }),
    /campaign roster belongs/,
  );
});
