import {
  chooseMatchSquad,
  validateSelection,
} from "../server/football-provider.mjs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
export async function verifyNationalLive({
  expected,
  fetcher = fetch,
  now = Date.now(),
} = {}) {
  if (!/^[a-f0-9]{40}$/.test(expected || ""))
    throw Error("Exact national API source commit required");
  async function get(action, params = {}) {
    const r = await fetcher(
      "https://adigunfifa2027.hephzibahbehulah.com/api/football?" +
        new URLSearchParams({ action, ...params }),
      {
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: { "Cache-Control": "no-cache" },
      },
    );
    if (!r.ok || r.headers.get("X-Adigun-Source-Commit") !== expected)
      throw Error("National API response/source mismatch");
    const d = await r.json(),
      age = now - Date.parse(d.retrievedAt);
    if (
      d.source !== "ESPN public football data" ||
      !Number.isFinite(age) ||
      age < -60000 ||
      age > 600000
    )
      throw Error("National API source freshness missing");
    return d;
  }
  const league = "fifa.friendly";
  const [c, t, h, a] = await Promise.all([
    get("competitions"),
    get("teams", { league }),
    get("roster", { league, team: "657" }),
    get("roster", { league, team: "448" }),
  ]);
  const home = t.data.find((x) => x.id === "657"),
    away = t.data.find((x) => x.id === "448");
  if (home?.name !== "Nigeria" || away?.name !== "England")
    throw Error("National source identities differ");
  const selection = {
    version: 1,
    competition: c.data.find((x) => x.id === league),
    home: { ...home, ...chooseMatchSquad(h.data) },
    away: { ...away, ...chooseMatchSquad(a.data) },
    formation: "4-3-3",
    retrievedAt: h.retrievedAt,
    source: h.source,
    seasons: [h.data.season, a.data.season],
  };
  validateSelection(selection);
  let recovered = 0;
  for (const [team, squad] of [
    [home, h.data],
    [away, a.data],
  ])
    for (const p of squad.players) {
      if (!p.numberSource) continue;
      const s = p.numberSource;
      if (
        s.type !== "match-lineup" ||
        s.teamId !== team.id ||
        !/^\d+$/.test(s.eventId) ||
        s.url !== "https://www.espn.com/soccer/match/_/gameId/" + s.eventId ||
        !Number.isFinite(Date.parse(s.date)) ||
        Date.parse(s.date) > now
      )
        throw Error("National shirt-number evidence inconsistent");
      recovered++;
    }
  return {
    sourceCommit: expected,
    teams: [home.name, away.name],
    players: selection.home.lineup.length + selection.away.lineup.length,
    recoveredNumbers: recovered,
    seasons: selection.seasons,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  console.log(
    "Canonical national squads verified:",
    JSON.stringify(
      await verifyNationalLive({
        expected: process.env.GITHUB_SHA || process.argv[2],
      }),
    ),
  );
