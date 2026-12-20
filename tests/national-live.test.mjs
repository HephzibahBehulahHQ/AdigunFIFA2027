import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyNationalLive } from "../scripts/check-national-football-live.mjs";
const r = JSON.parse(
  readFileSync(
    new URL("./fixtures/national-api-recordings.json", import.meta.url),
  ),
);
const expected = "a".repeat(40),
  now = Date.parse(r.rosters["657"].retrievedAt) + 1000;
function responder(change = (value) => value) {
  return async (url) => {
    const u = new URL(url),
      a = u.searchParams.get("action");
    let data =
      a === "competitions"
        ? r.competitions
        : a === "teams"
          ? r.teams
          : r.rosters[u.searchParams.get("team")];
    data = change(structuredClone(data), a, u.searchParams.get("team"));
    return new Response(JSON.stringify(data), {
      headers: { "X-Adigun-Source-Commit": expected },
    });
  };
}
test("canonical national gate requires actual full unique squads and their number evidence", async () => {
  const result = await verifyNationalLive({
    expected,
    now,
    fetcher: responder(),
  });
  assert.equal(result.players, 22);
  assert.deepEqual(result.teams, ["Nigeria", "England"]);
  assert.ok(result.recoveredNumbers > 0);
});
test("canonical national gate rejects missing player numbers and forged evidence", async () => {
  await assert.rejects(
    verifyNationalLive({
      expected,
      now,
      fetcher: responder((d, a, t) => {
        if (a === "roster" && t === "657")
          d.data.players.forEach((p) => (p.number = null));
        return d;
      }),
    }),
    /numbered/,
  );
  await assert.rejects(
    verifyNationalLive({
      expected,
      now,
      fetcher: responder((d, a, t) => {
        if (a === "roster" && t === "657")
          d.data.players.find((p) => p.numberSource).numberSource.teamId =
            "448";
        return d;
      }),
    }),
    /evidence/,
  );
});
