import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chooseLineup } from "../server/football-provider.mjs";
export async function verifyFootballLive({ expected, fetcher = fetch } = {}) {
  if (!/^[a-f0-9]{40}$/.test(expected || ""))
    throw Error("An exact API source commit is required");
  const root = "https://adigunfifa2027.hephzibahbehulah.com";
  async function request(path) {
    const response = await fetcher(root + path, {
      redirect: "error",
      signal: AbortSignal.timeout(20000),
      headers: { "Cache-Control": "no-cache" },
    });
    if (!response.ok) throw Error(`Football API HTTP ${response.status}`);
    if (response.headers.get("X-Adigun-Source-Commit") !== expected)
      throw Error("Football API source header differs from the release");
    return response.json();
  }
  const health = await request("/api/football/health");
  if (
    health.product !== "ADIGUNFIFA2027" ||
    health.service !== "football-data" ||
    health.sourceCommit !== expected
  )
    throw Error("Exact football API release is not live");
  async function data(action, params = {}) {
    const value = await request(
      "/api/football?" + new URLSearchParams({ action, ...params }),
    );
    const age = Date.now() - Date.parse(value.retrievedAt);
    if (
      value.source !== "ESPN public football data" ||
      !Number.isFinite(age) ||
      age < -60000 ||
      age > 600000 ||
      !("data" in value)
    )
      throw Error("Football API data lacks current source provenance");
    return value.data;
  }
  const competitions = await data("competitions");
  if (
    !Array.isArray(competitions) ||
    !competitions.some((c) => c.id === "eng.1")
  )
    throw Error("Source competition catalogue is unavailable");
  const teams = await data("teams", { league: "eng.1" });
  if (
    !Array.isArray(teams) ||
    teams.length < 2 ||
    teams.some((t) => !t.name || !/^\d+$/.test(t.id))
  )
    throw Error("Sourced teams are unavailable");
  for (const team of teams.slice(0, 2)) {
    const roster = await data("roster", { league: "eng.1", team: team.id });
    if (roster.teamId !== team.id)
      throw Error("Published roster belongs to another team");
    chooseLineup(roster);
  }
  const scores = await data("scoreboard", { league: "eng.1" });
  if (!Array.isArray(scores))
    throw Error("Published scoreboard is unavailable");
  const table = await data("standings", { league: "eng.1" });
  if (
    !table.season ||
    !Array.isArray(table.groups) ||
    !table.groups.length ||
    table.groups.some((g) => !Array.isArray(g.rows) || !g.rows.length)
  )
    throw Error("Published standings are unavailable");
  return {
    sourceCommit: expected,
    competitions: competitions.length,
    teams: teams.length,
    playableSquads: 2,
    fixtures: scores.length,
    standingsGroups: table.groups.length,
    season: table.season,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  let result, failure;
  for (let attempt = 0; attempt < 15; attempt++) {
    try {
      result = await verifyFootballLive({
        expected: process.env.GITHUB_SHA || process.argv[2],
      });
      break;
    } catch (error) {
      failure = error;
      if (attempt < 14) await new Promise((r) => setTimeout(r, 2000));
    }
  }
  if (!result) throw failure;
  console.log("Canonical football API verified:", JSON.stringify(result));
}
