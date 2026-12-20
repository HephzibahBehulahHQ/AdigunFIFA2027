import {
  recentNationalMatches,
  addVerifiedShirtNumbers,
} from "./national-shirt-numbers.mjs";
const ROOT = "https://site.api.espn.com/apis/";
const slug = (value) => {
  if (
    typeof value !== "string" ||
    !/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/.test(value) ||
    value.length > 60
  )
    throw Error("Invalid competition identifier");
  return value;
};
const teamId = (value) => {
  if (!/^\d{1,12}$/.test(String(value))) throw Error("Invalid team identifier");
  return String(value);
};
const color = (value) =>
  /^[a-f0-9]{6}$/i.test(value || "") ? "#" + value : null;
const text = (value, max = 120) =>
  typeof value === "string" ? value.slice(0, max) : "";
const safeLink = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" &&
      (/(^|\.)espn(?:cdn)?\.com$/.test(u.hostname) ||
        u.hostname === "a.espncdn.com")
      ? u.href
      : null;
  } catch {
    return null;
  }
};
const REGIONS = {
  eng: "England",
  sco: "Scotland",
  ger: "Germany",
  esp: "Spain",
  ita: "Italy",
  fra: "France",
  nga: "Nigeria",
  rsa: "South Africa",
  por: "Portugal",
  ned: "Netherlands",
  bel: "Belgium",
  aut: "Austria",
  den: "Denmark",
  nor: "Norway",
  swe: "Sweden",
  gre: "Greece",
  tur: "Türkiye",
  rus: "Russia",
  usa: "United States",
  can: "Canada",
  mex: "Mexico",
  arg: "Argentina",
  bra: "Brazil",
  bol: "Bolivia",
  chi: "Chile",
  col: "Colombia",
  ecu: "Ecuador",
  par: "Paraguay",
  per: "Peru",
  uru: "Uruguay",
  ven: "Venezuela",
  crc: "Costa Rica",
  gua: "Guatemala",
  hon: "Honduras",
  slv: "El Salvador",
  aus: "Australia",
  chn: "China",
  ind: "India",
  jpn: "Japan",
  ksa: "Saudi Arabia",
  caf: "Africa",
  uefa: "Europe",
  afc: "Asia",
  aff: "Southeast Asia",
  concacaf: "North and Central America",
  conmebol: "South America",
  fifa: "International",
  friendly: "International",
  global: "International",
  nonfifa: "International",
};
export function normalizeCompetitions(raw) {
  if (!Array.isArray(raw?.leagues)) throw Error("Invalid competition response");
  const items = raw.leagues
    .filter((l) => l.slug && l.name)
    .map((l) => ({
      id: slug(l.slug),
      name: text(l.name),
      region: REGIONS[l.slug.split(".")[0]] || null,
      hasStandings: !!l.hasStandings,
      sourceId: String(l.id),
    }));
  if (!items.length) throw Error("Empty competition response");
  if (!items.some((c) => c.id === "nga.1"))
    items.push({
      id: "nga.1",
      name: "Nigerian Premier Football League",
      region: "Nigeria",
      hasStandings: true,
      sourceId: null,
    });
  return items;
}
export function normalizeTeams(raw, league) {
  const group = raw?.sports?.[0]?.leagues?.[0];
  if (!group || !Array.isArray(group.teams))
    throw Error("Invalid teams response");
  return group.teams.map(({ team: t }) => {
    if (!t?.displayName) throw Error("Invalid club record");
    return {
      id: teamId(t.id),
      league: slug(league),
      name: text(t.displayName),
      short: text(t.abbreviation, 12),
      color: color(t.color),
      alternateColor: color(t.alternateColor),
      crest: safeLink(t.logos?.[0]?.href),
      sourceUrl: safeLink(
        t.links?.find((l) => l.rel?.includes("clubhouse"))?.href,
      ),
    };
  });
}
export function normalizeRoster(raw, id, league) {
  if (
    !raw?.team ||
    String(raw.team.id) !== String(id) ||
    !Array.isArray(raw.athletes)
  )
    throw Error("Roster does not match the selected team");
  const seen = new Set();
  const players = raw.athletes.map((p) => {
    const key = teamId(p.id);
    if (seen.has(key) || !p.displayName)
      throw Error("Duplicate or unnamed roster player");
    seen.add(key);
    const n = Number(p.jersey);
    const role =
      { G: "GK", GK: "GK", D: "DEF", M: "MID", F: "FWD" }[
        p.position?.abbreviation
      ] || null;
    return {
      id: key,
      name: text(p.displayName),
      number: Number.isInteger(n) && n > 0 && n < 100 ? n : null,
      role,
      heightCm:
        typeof p.height === "number" &&
        p.height >= 52 &&
        p.height <= 90 &&
        typeof p.displayHeight === "string" &&
        p.displayHeight.includes("'")
          ? Math.round(p.height * 2.54 * 10) / 10
          : null,
      nationality: text(p.citizenship),
      position: text(p.position?.displayName),
      sourceUrl: safeLink(
        p.links?.find((l) => l.rel?.includes("playercard"))?.href,
      ),
    };
  });
  return {
    teamId: teamId(id),
    league: slug(league),
    season: text(raw.season?.displayName),
    providerUpdatedAt: typeof raw.timestamp === "string" ? raw.timestamp : null,
    players,
  };
}
export function normalizeStandings(raw) {
  const groups = [];
  const visit = (node) => {
    if (node?.standings?.entries?.length) {
      const seen = new Set();
      const rows = node.standings.entries.map((entry) => {
        const id = teamId(entry.team?.id);
        if (seen.has(id) || !entry.team?.displayName)
          throw Error("Duplicate or unnamed standings team");
        seen.add(id);
        const statistic = (name) => {
          const value = entry.stats?.find((s) => s.name === name)?.value;
          return typeof value === "number" && Number.isFinite(value)
            ? value
            : null;
        };
        return {
          teamId: id,
          name: text(entry.team.displayName),
          rank: statistic("rank"),
          played: statistic("gamesPlayed"),
          won: statistic("wins"),
          drawn: statistic("ties"),
          lost: statistic("losses"),
          goalsFor: statistic("pointsFor"),
          goalsAgainst: statistic("pointsAgainst"),
          goalDifference: statistic("pointDifferential"),
          points: statistic("points"),
          deductions: statistic("deductions"),
          note: text(entry.note?.description),
        };
      });
      groups.push({
        id: text(String(node.id ?? groups.length)),
        name: text(node.name),
        rows,
      });
    }
    for (const child of node?.children || []) visit(child);
  };
  visit(raw);
  if (!groups.length)
    throw Error("No published standings are available for this competition");
  return { season: text(raw.season?.displayName), groups };
}
export function chooseLineup(roster, formation = "4-3-3") {
  if (!Array.isArray(roster?.players))
    throw Error("No sourced squad is loaded");
  const slots = {
    "4-3-3": { GK: 1, DEF: 4, MID: 3, FWD: 3 },
    "4-4-2": { GK: 1, DEF: 4, MID: 4, FWD: 2 },
    "3-5-2": { GK: 1, DEF: 3, MID: 5, FWD: 2 },
  }[formation];
  if (!slots) throw Error("Unsupported formation");
  const candidates = [];
  for (const [role, count] of Object.entries(slots)) {
    const eligible = roster.players
      .filter((p) => p.role === role && p.number !== null)
      .sort((a, b) =>
        role === "GK" ? Number(b.number === 1) - Number(a.number === 1) : 0,
      );
    if (eligible.length < count)
      throw Error(
        `Squad lacks ${count} numbered ${role} players for ${formation}`,
      );
    for (let i = 0; i < count; i++) candidates.push(eligible);
  }
  // Prefer source order. Reassign an earlier slot only when a later role
  // needs its shirt number and has no unused alternative.
  const result = [];
  const owners = new Map();
  function assign(slot, seen) {
    for (const player of candidates[slot]) {
      if (!owners.has(player.number)) {
        owners.set(player.number, slot);
        result[slot] = player;
        return true;
      }
    }
    for (const player of candidates[slot]) {
      if (seen.has(player.number)) continue;
      seen.add(player.number);
      if (assign(owners.get(player.number), seen)) {
        owners.set(player.number, slot);
        result[slot] = player;
        return true;
      }
    }
    return false;
  }
  for (let slot = 0; slot < candidates.length; slot++) {
    if (!assign(slot, new Set()))
      throw Error(
        "Starting XI must have eleven unique players and shirt numbers",
      );
  }
  if (
    new Set(result.map((p) => p.id)).size !== 11 ||
    new Set(result.map((p) => p.number)).size !== 11
  )
    throw Error(
      "Starting XI must have eleven unique players and shirt numbers",
    );
  return result;
}
export function chooseMatchSquad(roster, formation = "4-3-3") {
  const lineup = chooseLineup(roster, formation);
  const ids = new Set(lineup.map((p) => p.id)),
    numbers = new Set(lineup.map((p) => p.number));
  const bench = [];
  for (const p of roster.players) {
    if (bench.length === 15) break;
    if (
      ids.has(p.id) ||
      numbers.has(p.number) ||
      !Number.isInteger(p.number) ||
      p.number < 1 ||
      p.number > 99 ||
      !["GK", "DEF", "MID", "FWD"].includes(p.role)
    )
      continue;
    bench.push({ ...p });
    ids.add(p.id);
    numbers.add(p.number);
  }
  return { lineup, bench };
}
export function validateSelection(value) {
  if (
    value?.controlledTeam !== undefined &&
    ![0, 1].includes(value.controlledTeam)
  )
    throw Error("Invalid selected control team");
  if (
    value?.version !== 1 ||
    !value.competition?.id ||
    !value.competition.name ||
    !value.home ||
    !value.away ||
    value.home.id === value.away.id
  )
    throw Error("Choose two different real teams");
  slug(value.competition.id);
  for (const team of [value.home, value.away]) {
    teamId(team.id);
    if (
      !team.name ||
      typeof team.name !== "string" ||
      team.name.length > 120 ||
      !Array.isArray(team.lineup) ||
      team.lineup.length !== 11
    )
      throw Error("Each team needs eleven sourced players");
    if (
      team.bench !== undefined &&
      (!Array.isArray(team.bench) || team.bench.length > 15)
    )
      throw Error("Invalid sourced substitute bench");
    const squad = [...team.lineup, ...(team.bench || [])];
    if (
      new Set(squad.map((p) => p.id)).size !== squad.length ||
      new Set(squad.map((p) => p.number)).size !== squad.length
    )
      throw Error("Duplicate player or shirt number");
    if (team.lineup.filter((p) => p.role === "GK").length !== 1)
      throw Error("Each team needs one goalkeeper");
    for (const p of squad) {
      teamId(p.id);
      if (
        typeof p.name !== "string" ||
        !p.name.trim() ||
        p.name.length > 120 ||
        !Number.isInteger(p.number) ||
        p.number < 1 ||
        p.number > 99 ||
        !["GK", "DEF", "MID", "FWD"].includes(p.role)
      )
        throw Error("Invalid player record");
    }
  }
  if (
    typeof value.retrievedAt !== "string" ||
    !Number.isFinite(Date.parse(value.retrievedAt))
  )
    throw Error("Missing data retrieval date");
  return value;
}
export function createFootballProvider(
  fetcher = fetch,
  { cache = new Map() } = {},
) {
  let active = 0;
  const queue = [];
  const semaphore = async () => {
    if (active >= 3) await new Promise((r) => queue.push(r));
    active++;
    return () => {
      active--;
      queue.shift()?.();
    };
  };
  async function request(path) {
    const url = ROOT + path;
    if (cache.has(path) && cache.get(path).expires > Date.now())
      return cache.get(path).value;
    const release = await semaphore();
    try {
      const r = await fetcher(url, {
        signal: AbortSignal.timeout(20000),
        headers: { Accept: "application/json" },
      });
      if (!r.ok) throw Error("Football provider returned HTTP " + r.status);
      const length = Number(r.headers?.get?.("content-length") || 0);
      if (length > 6000000) throw Error("Provider response exceeds limit");
      const body = await r.text();
      if (body.length > 6000000) throw Error("Provider response exceeds limit");
      const value = JSON.parse(body);
      if (cache.size > 200) cache.delete(cache.keys().next().value);
      cache.set(path, {
        value,
        retrievedAt: new Date().toISOString(),
        expires: Date.now() + (path.includes("scoreboard") ? 15000 : 300000),
      });
      return value;
    } finally {
      release();
    }
  }
  return {
    async read(action, { league, team } = {}) {
      let data,
        providerUpdatedAt = null,
        retrievedAt = null;
      const get = async (path, version = "site/v2") => {
        path = version + "/" + path;
        const value = await request(path);
        retrievedAt = cache.get(path)?.retrievedAt || null;
        return value;
      };
      if (action === "competitions")
        data = normalizeCompetitions(
          await get("leagues/dropdown?region=us&lang=en&sport=soccer"),
        );
      else {
        league = slug(league);
        const base = "sports/soccer/" + league + "/";
        if (action === "teams")
          data = normalizeTeams(await get(base + "teams?limit=1000"), league);
        else if (action === "roster") {
          const raw = await get(base + "teams/" + teamId(team) + "/roster");
          data = normalizeRoster(raw, team, league);
          if (
            league === "fifa.friendly" &&
            data.players.filter((p) => p.number !== null).length < 11
          ) {
            try {
              const year = Number(data.season.match(/\b20\d{2}\b/)?.[0]);
              if (!Number.isInteger(year))
                throw Error("National season year unavailable");
              const schedule = await get(
                base + "teams/" + teamId(team) + "/schedule?season=" + year,
              );
              for (const event of recentNationalMatches(schedule, team, year)) {
                const summary = await get(base + "summary?event=" + event.id);
                data = addVerifiedShirtNumbers(data, summary, event, team);
                try {
                  chooseLineup(data);
                  break;
                } catch {}
              }
            } catch (error) {
              if (error?.name === "AbortError") throw error;
              // Keep the published roster when optional match evidence is unavailable.
            }
          }
          providerUpdatedAt = data.providerUpdatedAt;
        } else if (action === "standings") {
          data = normalizeStandings(await get(base + "standings", "v2"));
        } else if (action === "scoreboard") {
          const raw = await get(base + "scoreboard?limit=100");
          data = (raw.events || []).map((e) => ({
            id: String(e.id),
            name: text(e.name),
            date: e.date,
            status: text(e.status?.type?.description),
            completed: !!e.status?.type?.completed,
            clock: text(e.status?.displayClock),
            teams: (e.competitions?.[0]?.competitors || []).map((c) => ({
              id: String(c.team?.id),
              name: text(c.team?.displayName),
              homeAway: c.homeAway,
              score: text(String(c.score ?? ""), 8),
            })),
          }));
        } else throw Error("Unsupported football request");
      }
      return {
        source: "ESPN public football data",
        retrievedAt: retrievedAt || new Date().toISOString(),
        providerUpdatedAt,
        data,
      };
    },
  };
}
