import { checkDismissals } from "./suspensions.js";
import { shootoutResult } from "../../football/src/shootout-rules.js";
// A repaired competition core. Uploaded sample fixtures skipped duplicate pairs
// and never drew own-pot opponents; generated fixtures must pass all invariants.
export function seededRandom(seed = 1) {
  let value = Number(seed) >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = (items, rng) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pair = (a, b) => [a, b].sort().join("|");
const validCoefficient = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "number" && Number.isFinite(value) && value >= 0);
const disciplinaryPoints = (value) => {
  const points = value ?? 0;
  if (!Number.isSafeInteger(points) || points < 0)
    throw Error("Invalid disciplinary points");
  return points;
};
export function validatePool(teams, { associationLimits = true } = {}) {
  if (!Array.isArray(teams) || teams.length !== 36)
    throw Error("The league phase requires exactly 36 real club records");
  const ids = new Set(),
    counts = new Map();
  for (const t of teams) {
    if (!validCoefficient(t.coefficient))
      throw Error("Invalid club coefficient");
    if (
      typeof t.id !== "string" ||
      !/^[a-zA-Z0-9._-]{1,60}$/.test(t.id) ||
      ids.has(t.id) ||
      typeof t.name !== "string" ||
      !t.name.trim() ||
      typeof t.country !== "string" ||
      !t.country.trim() ||
      ![1, 2, 3, 4].includes(t.pot)
    )
      throw Error("Invalid, duplicate or unassigned club record");
    ids.add(t.id);
    counts.set(t.country, (counts.get(t.country) || 0) + 1);
  }
  for (const p of [1, 2, 3, 4]) {
    const pot = teams.filter((t) => t.pot === p);
    if (pot.length !== 9) throw Error("Every pot must contain nine clubs");
    if (associationLimits) {
      const associations = new Map();
      for (const t of pot)
        associations.set(t.country, (associations.get(t.country) || 0) + 1);
      if ([...associations.values()].some((n) => n > 4))
        throw Error("A pot cannot satisfy the same-association restriction");
    }
  }
  if (
    associationLimits &&
    [...counts.values()].some((n) => n * 8 > (36 - n) * 2)
  )
    throw Error(
      "The supplied pool cannot satisfy the maximum two opponents per other association",
    );
  return teams;
}
export function validateDraw(
  teams,
  fixtures,
  { associationLimits = true } = {},
) {
  validatePool(teams, { associationLimits });
  if (!Array.isArray(fixtures) || fixtures.length !== 144)
    throw Error("The league phase needs 144 fixtures");
  const byId = new Map(teams.map((t) => [t.id, t])),
    pairs = new Set(),
    days = Array.from({ length: 8 }, () => new Set()),
    stats = new Map(
      teams.map((t) => [t.id, { home: 0, away: 0, pots: {}, countries: {} }]),
    );
  for (const f of fixtures) {
    const h = byId.get(f.homeId),
      a = byId.get(f.awayId);
    if (
      !h ||
      !a ||
      h.id === a.id ||
      !Number.isInteger(f.matchday) ||
      f.matchday < 1 ||
      f.matchday > 8
    )
      throw Error("Invalid fixture");
    const key = pair(h.id, a.id);
    if (pairs.has(key)) throw Error("A pair meets more than once");
    pairs.add(key);
    const day = days[f.matchday - 1];
    if (day.has(h.id) || day.has(a.id))
      throw Error("A club plays twice on one matchday");
    day.add(h.id);
    day.add(a.id);
    for (const [team, opponent, side] of [
      [h, a, "home"],
      [a, h, "away"],
    ]) {
      const row = stats.get(team.id);
      row[side]++;
      const pot = (row.pots[opponent.pot] ??= { home: 0, away: 0 });
      pot[side]++;
      row.countries[opponent.country] =
        (row.countries[opponent.country] || 0) + 1;
      if (
        associationLimits &&
        (team.country === opponent.country ||
          row.countries[opponent.country] > 2)
      )
        throw Error("Association draw restriction violated");
    }
  }
  if (days.some((d) => d.size !== 36))
    throw Error("Each matchday requires 18 complete fixtures");
  for (const row of stats.values()) {
    if (row.home !== 4 || row.away !== 4)
      throw Error("Each club needs four home and four away matches");
    for (const p of [1, 2, 3, 4])
      if (row.pots[p]?.home !== 1 || row.pots[p]?.away !== 1)
        throw Error(
          "Each club needs one home and one away opponent from every pot",
        );
  }
  return true;
}
function evenComponents(edges, vertices) {
  const adjacency = new Map(vertices.map((id) => [id, []]));
  for (const e of edges) {
    adjacency.get(e.homeId).push(e.awayId);
    adjacency.get(e.awayId).push(e.homeId);
  }
  const visited = new Set();
  for (const id of vertices) {
    if (visited.has(id)) continue;
    const stack = [id];
    let n = 0;
    while (stack.length) {
      const v = stack.pop();
      if (visited.has(v)) continue;
      visited.add(v);
      n++;
      stack.push(...adjacency.get(v).filter((x) => !visited.has(x)));
    }
    if (n % 2) return false;
  }
  return true;
}
function perfectMatching(edges, vertices, rng, deadline, accept) {
  const adjacency = new Map(vertices.map((id) => [id, []]));
  for (let i = 0; i < edges.length; i++) {
    adjacency.get(edges[i].homeId).push(i);
    adjacency.get(edges[i].awayId).push(i);
  }
  const used = new Set(),
    chosen = [];
  let nodes = 0;
  function search() {
    if (++nodes > 50000 || Date.now() > deadline) return false;
    if (used.size === vertices.length) return accept(chosen);
    let vertex, options;
    for (const id of vertices) {
      if (used.has(id)) continue;
      const available = adjacency.get(id).filter((i) => {
        const e = edges[i];
        return !used.has(e.homeId) && !used.has(e.awayId);
      });
      if (!available.length) return false;
      if (!options || available.length < options.length) {
        vertex = id;
        options = available;
        if (options.length === 1) break;
      }
    }
    for (const i of shuffled(options, rng)) {
      const e = edges[i];
      used.add(e.homeId);
      used.add(e.awayId);
      chosen.push(i);
      if (search()) return true;
      chosen.pop();
      used.delete(e.homeId);
      used.delete(e.awayId);
    }
    return false;
  }
  return search() ? [...chosen] : null;
}
function schedule(edges, vertices, rng, deadline) {
  for (let attempt = 0; attempt < 80 && Date.now() < deadline; attempt++) {
    let remaining = [...edges];
    const rounds = [];
    let fail = false;
    for (let round = 0; round < 6; round++) {
      const indices = perfectMatching(
        remaining,
        vertices,
        rng,
        deadline,
        (selected) => {
          const taken = new Set(selected);
          return evenComponents(
            remaining.filter((_, i) => !taken.has(i)),
            vertices,
          );
        },
      );
      if (!indices) {
        fail = true;
        break;
      }
      const taken = new Set(indices);
      rounds.push(indices.map((i) => remaining[i]));
      remaining = remaining.filter((_, i) => !taken.has(i));
    }
    if (fail) continue;
    const first = perfectMatching(
      remaining,
      vertices,
      rng,
      deadline,
      () => true,
    );
    if (!first) continue;
    const used = new Set(first);
    rounds.push(
      first.map((i) => remaining[i]),
      remaining.filter((_, i) => !used.has(i)),
    );
    return rounds.flatMap((list, day) =>
      list.map((e) => ({
        ...e,
        id: `ucl-${day + 1}-${e.homeId}-${e.awayId}`,
        matchday: day + 1,
        played: false,
        homeGoals: null,
        awayGoals: null,
      })),
    );
  }
  return null;
}
export function generateLeagueDraw(
  teams,
  { seed = 1, associationLimits = true, maxMilliseconds = 2500 } = {},
) {
  validatePool(teams, { associationLimits });
  const rng = seededRandom(seed),
    deadline = Date.now() + maxMilliseconds,
    vertices = teams.map((t) => t.id),
    pots = [1, 2, 3, 4].map((p) => teams.filter((t) => t.pot === p));
  for (let attempt = 0; attempt < 120 && Date.now() < deadline; attempt++) {
    const edges = [],
      pairs = new Set(),
      countries = new Map(teams.map((t) => [t.id, new Map()]));
    const allowed = (a, b) =>
      a.id !== b.id &&
      !pairs.has(pair(a.id, b.id)) &&
      (!associationLimits ||
        (a.country !== b.country &&
          (countries.get(a.id).get(b.country) || 0) < 2 &&
          (countries.get(b.id).get(a.country) || 0) < 2));
    const add = (a, b) => {
      edges.push({ homeId: a.id, awayId: b.id });
      pairs.add(pair(a.id, b.id));
      for (const [t, o] of [
        [a, b],
        [b, a],
      ])
        countries
          .get(t.id)
          .set(o.country, (countries.get(t.id).get(o.country) || 0) + 1);
    };
    const remove = (a, b) => {
      edges.pop();
      pairs.delete(pair(a.id, b.id));
      for (const [t, o] of [
        [a, b],
        [b, a],
      ])
        countries
          .get(t.id)
          .set(o.country, countries.get(t.id).get(o.country) - 1);
    };
    let failed = false;
    for (const source of pots) {
      const pool = shuffled(source, rng),
        path = [pool[0]],
        used = new Set([pool[0].id]);
      let nodes = 0;
      function cycle() {
        if (++nodes > 10000 || Date.now() > deadline) return false;
        if (path.length === 9) {
          if (!allowed(path[8], path[0])) return false;
          add(path[8], path[0]);
          return true;
        }
        const from = path.at(-1);
        for (const next of shuffled(
          pool.filter((t) => !used.has(t.id) && allowed(from, t)),
          rng,
        )) {
          add(from, next);
          used.add(next.id);
          path.push(next);
          if (cycle()) return true;
          path.pop();
          used.delete(next.id);
          remove(from, next);
        }
        return false;
      }
      if (!cycle()) {
        failed = true;
        break;
      }
    }
    if (failed) continue;
    for (let a = 0; a < 4 && !failed; a++)
      for (let b = a + 1; b < 4 && !failed; b++)
        for (const [left, right] of [
          [pots[a], pots[b]],
          [pots[b], pots[a]],
        ]) {
          const assigned = new Set(),
            taken = new Set();
          let nodes = 0;
          function match() {
            if (++nodes > 10000 || Date.now() > deadline) return false;
            if (assigned.size === 9) return true;
            let from, options;
            for (const t of shuffled(
              left.filter((t) => !assigned.has(t.id)),
              rng,
            )) {
              const available = right.filter(
                (o) => !taken.has(o.id) && allowed(t, o),
              );
              if (!available.length) return false;
              if (!options || available.length < options.length) {
                from = t;
                options = available;
              }
            }
            for (const to of shuffled(options, rng)) {
              add(from, to);
              assigned.add(from.id);
              taken.add(to.id);
              if (match()) return true;
              taken.delete(to.id);
              assigned.delete(from.id);
              remove(from, to);
            }
            return false;
          }
          if (!match()) {
            failed = true;
            break;
          }
        }
    if (failed) continue;
    const fixtures = schedule(edges, vertices, rng, deadline);
    if (fixtures) {
      validateDraw(teams, fixtures, { associationLimits });
      return fixtures;
    }
  }
  throw Error(
    "A valid draw could not be completed within the bounded search; check the pool or retry a different seed",
  );
}
const score = (n) => Number.isInteger(n) && n >= 0 && n <= 100;
export function computeLeagueTable(teams, fixtures) {
  if (teams.some((t) => !validCoefficient(t.coefficient)))
    throw Error("Invalid club coefficient");
  const rows = new Map(
    teams.map((t) => [
      t.id,
      {
        teamId: t.id,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        points: 0,
        awayGoals: 0,
        awayWins: 0,
        opponentsPoints: 0,
        opponentsGd: 0,
        opponentsGf: 0,
        disciplinary: 0,
        coefficient: Number.isFinite(t.coefficient) ? t.coefficient : null,
      },
    ]),
  );
  const seen = new Set(),
    opponents = new Map(teams.map((t) => [t.id, new Set()]));
  for (const f of fixtures) {
    if (!rows.has(f.homeId) || !rows.has(f.awayId) || f.homeId === f.awayId)
      throw Error("Unknown fixture club");
    opponents.get(f.homeId).add(f.awayId);
    opponents.get(f.awayId).add(f.homeId);
    const homeDisciplinary = disciplinaryPoints(f.homeDisciplinary);
    const awayDisciplinary = disciplinaryPoints(f.awayDisciplinary);
    if (!f.played) continue;
    if (!score(f.homeGoals) || !score(f.awayGoals) || seen.has(f.id))
      throw Error("Invalid or duplicate fixture result");
    seen.add(f.id);
    const h = rows.get(f.homeId),
      a = rows.get(f.awayId);
    h.played++;
    a.played++;
    h.gf += f.homeGoals;
    h.ga += f.awayGoals;
    a.gf += f.awayGoals;
    a.ga += f.homeGoals;
    a.awayGoals += f.awayGoals;
    h.disciplinary += homeDisciplinary;
    a.disciplinary += awayDisciplinary;
    if (
      !Number.isSafeInteger(h.disciplinary) ||
      !Number.isSafeInteger(a.disciplinary)
    )
      throw Error("Unsafe disciplinary total");
    if (f.homeGoals > f.awayGoals) {
      h.points += 3;
      h.won++;
      a.lost++;
    } else if (f.homeGoals < f.awayGoals) {
      a.points += 3;
      a.won++;
      a.awayWins++;
      h.lost++;
    } else {
      h.points++;
      a.points++;
      h.drawn++;
      a.drawn++;
    }
  }
  for (const row of rows.values()) {
    row.gd = row.gf - row.ga;
    for (const id of opponents.get(row.teamId)) {
      const o = rows.get(id);
      row.opponentsPoints += o.points;
      row.opponentsGd += o.gf - o.ga;
      row.opponentsGf += o.gf;
    }
  }
  const criteria = [
    "points",
    "gd",
    "gf",
    "awayGoals",
    "won",
    "awayWins",
    "opponentsPoints",
    "opponentsGd",
    "opponentsGf",
  ];
  return [...rows.values()]
    .sort((a, b) => {
      for (const key of criteria) if (a[key] !== b[key]) return b[key] - a[key];
      if (a.disciplinary !== b.disciplinary)
        return a.disciplinary - b.disciplinary;
      if (
        a.coefficient !== null &&
        b.coefficient !== null &&
        a.coefficient !== b.coefficient
      )
        return b.coefficient - a.coefficient;
      return a.teamId.localeCompare(b.teamId);
    })
    .map((row, i) => ({
      ...row,
      position: i + 1,
      qualification: i < 8 ? "r16" : i < 24 ? "playoff" : "eliminated",
    }));
}
export function createTie(homeId, awayId, round, index = 0) {
  if (
    homeId === awayId ||
    !["playoff", "r16", "qf", "sf", "final"].includes(round)
  )
    throw Error("Invalid knockout tie");
  return {
    id: `${round}-${index}-${homeId}-${awayId}`,
    round,
    homeId,
    awayId,
    legs:
      round === "final"
        ? [{ homeId, awayId, homeGoals: null, awayGoals: null }]
        : [
            { homeId, awayId, homeGoals: null, awayGoals: null },
            {
              homeId: awayId,
              awayId: homeId,
              homeGoals: null,
              awayGoals: null,
            },
          ],
    extraTime: null,
    penalties: null,
    winnerId: null,
  };
}
export function resolveTie(tie) {
  if (
    !Array.isArray(tie.legs) ||
    tie.legs.length !== (tie.round === "final" ? 1 : 2)
  )
    throw Error("Invalid leg count");
  for (let i = 0; i < tie.legs.length; i++) {
    const leg = tie.legs[i],
      home = i === 0 ? tie.homeId : tie.awayId,
      away = i === 0 ? tie.awayId : tie.homeId;
    if (leg.homeId !== home || leg.awayId !== away)
      throw Error("Invalid leg participants or order");
    if ((leg.homeGoals === null) !== (leg.awayGoals === null))
      throw Error("Incomplete leg score");
    if (i > 0 && leg.homeGoals !== null && tie.legs[i - 1].homeGoals === null)
      throw Error("Earlier knockout leg must be completed first");
  }
  let home = 0,
    away = 0;
  for (const leg of tie.legs) {
    if (leg.homeGoals === null || leg.awayGoals === null)
      return { complete: false, needs: null, winnerId: null };
    if (!score(leg.homeGoals) || !score(leg.awayGoals))
      throw Error("Invalid leg score");
    if (leg.homeId === tie.homeId) {
      home += leg.homeGoals;
      away += leg.awayGoals;
    } else if (leg.homeId === tie.awayId) {
      home += leg.awayGoals;
      away += leg.homeGoals;
    } else throw Error("Invalid leg participants");
  }
  if (home === away) {
    if (!tie.extraTime)
      return {
        complete: false,
        needs: "extra-time",
        winnerId: null,
        aggregate: [home, away],
      };
    if (!score(tie.extraTime.home) || !score(tie.extraTime.away))
      throw Error("Invalid extra-time result");
    home += tie.extraTime.home;
    away += tie.extraTime.away;
  }
  if (home !== away)
    return {
      complete: true,
      needs: null,
      winnerId: home > away ? tie.homeId : tie.awayId,
      aggregate: [home, away],
    };
  if (!tie.penalties)
    return {
      complete: false,
      needs: "penalties",
      winnerId: null,
      aggregate: [home, away],
    };
  if (
    !score(tie.penalties.home) ||
    !score(tie.penalties.away) ||
    tie.penalties.home === tie.penalties.away
  )
    throw Error("A shootout must identify one winner");
  return {
    complete: true,
    needs: null,
    winnerId: tie.penalties.home > tie.penalties.away ? tie.homeId : tie.awayId,
    aggregate: [home, away],
    penalties: { ...tie.penalties },
  };
}
export function seededPlayoffs(table, { seed = 1 } = {}) {
  if (
    table.length !== 36 ||
    table.some((row) => row.played !== 8) ||
    new Set(table.map((row) => row.teamId)).size !== 36
  )
    throw Error("A complete league table is required");
  const rng = seededRandom(seed),
    ties = [];
  for (let i = 0; i < 4; i++) {
    const high = table.slice(8 + i * 2, 10 + i * 2),
      low = shuffled(table.slice(22 - i * 2, 24 - i * 2), rng);
    for (let n = 0; n < 2; n++)
      ties.push(
        createTie(low[n].teamId, high[n].teamId, "playoff", ties.length),
      );
  }
  return ties;
}
export function seededRoundOf16(table, playoffs, { seed = 1 } = {}) {
  if (
    table.length !== 36 ||
    playoffs.length !== 8 ||
    playoffs.some((t) => !resolveTie(t).complete)
  )
    throw Error("All eight playoffs must be resolved");
  const rng = seededRandom(seed),
    ties = [];
  for (let group = 0; group < 4; group++) {
    const winners = shuffled(
      playoffs
        .slice((3 - group) * 2, (4 - group) * 2)
        .map((t) => resolveTie(t).winnerId),
      rng,
    );
    for (let i = 0; i < 2; i++)
      ties.push(
        createTie(winners[i], table[group * 2 + i].teamId, "r16", ties.length),
      );
  }
  return ties;
}
export function advanceKnockout(ties, round) {
  const sizes = { r16: 8, qf: 4, sf: 2 };
  if (
    !sizes[round] ||
    ties.length !== sizes[round] ||
    ties.some((t) => !resolveTie(t).complete)
  )
    throw Error("The entire knockout round must be resolved");
  const winners = ties.map((t) => resolveTie(t).winnerId);
  let pairs, next;
  if (round === "r16") {
    pairs = [
      [0, 7],
      [3, 4],
      [1, 6],
      [2, 5],
    ];
    next = "qf";
  } else {
    pairs = Array.from({ length: winners.length / 2 }, (_, i) => [
      i * 2,
      i * 2 + 1,
    ]);
    next = round === "qf" ? "sf" : "final";
  }
  return pairs.map(([a, b], i) => createTie(winners[a], winners[b], next, i));
}
function poisson(mean, rng) {
  let product = 1,
    n = 0,
    limit = Math.exp(-mean);
  do {
    product *= Math.max(0.000001, rng());
    n++;
  } while (product > limit && n < 30);
  return n - 1;
}
export function simulateGame(home, away, rng = seededRandom(1)) {
  const h = Number.isFinite(home.gameStrength) ? home.gameStrength : 75,
    a = Number.isFinite(away.gameStrength) ? away.gameStrength : 75;
  const delta = Math.max(-40, Math.min(40, h - a));
  const expectedHome = Math.max(0.15, Math.min(4, 1.5 * Math.exp(delta / 45))),
    expectedAway = Math.max(0.15, Math.min(4, 1.15 * Math.exp(-delta / 45)));
  return {
    homeGoals: poisson(expectedHome, rng),
    awayGoals: poisson(expectedAway, rng),
    expectedGoals: [expectedHome, expectedAway],
    source: "game-simulation",
    model: "seeded-poisson",
  };
}
export function simulateTie(tie, teams, rng = seededRandom(1)) {
  const result = structuredClone(tie);
  for (const leg of result.legs)
    if (leg.homeGoals === null) {
      Object.assign(
        leg,
        simulateGame(teams[leg.homeId], teams[leg.awayId], rng),
      );
    }
  let outcome = resolveTie(result);
  if (outcome.needs === "extra-time") {
    const r = simulateGame(teams[tie.homeId], teams[tie.awayId], rng);
    result.extraTime = {
      home: poisson(r.expectedGoals[0] / 3, rng),
      away: poisson(r.expectedGoals[1] / 3, rng),
      source: "game-simulation",
    };
    outcome = resolveTie(result);
  }
  if (outcome.needs === "penalties") {
    let h = 0,
      a = 0;
    for (let kick = 0; kick < 5; kick++) {
      h += rng() < 0.76 ? 1 : 0;
      a += rng() < 0.76 ? 1 : 0;
    }
    let sudden = 0;
    while (h === a && sudden++ < 50) {
      h += rng() < 0.76 ? 1 : 0;
      a += rng() < 0.76 ? 1 : 0;
    }
    if (h === a) throw Error("Shootout simulation did not finish; retry");
    result.penalties = { home: h, away: a, source: "game-simulation" };
    outcome = resolveTie(result);
  }
  result.winnerId = outcome.winnerId;
  return result;
}
export function createSeason(
  teams,
  {
    userTeamId,
    seed = 1,
    season,
    venue,
    associationLimits = true,
    maxMilliseconds = 2500,
    fixtures: suppliedFixtures = null,
  } = {},
) {
  validatePool(teams, { associationLimits });
  if (
    !teams.some((t) => t.id === userTeamId) ||
    typeof season !== "string" ||
    !season.trim() ||
    typeof venue !== "string" ||
    !venue.trim()
  )
    throw Error("Choose a club, season and sourced final venue");
  const fixtures =
    suppliedFixtures === null
      ? generateLeagueDraw(teams, {
          seed,
          associationLimits,
          maxMilliseconds,
        })
      : structuredClone(suppliedFixtures);
  if (suppliedFixtures !== null) {
    validateDraw(teams, fixtures, { associationLimits });
    if (
      fixtures.some(
        (f) =>
          f.played !== false || f.homeGoals !== null || f.awayGoals !== null,
      )
    )
      throw Error("A new game campaign must start with unplayed fixtures");
  }
  return {
    version: 1,
    id: `ucl-${String(seed)}-${userTeamId}`,
    revision: 0,
    season,
    venue,
    userTeamId,
    seed,
    associationLimits,
    teams: Object.fromEntries(teams.map((t) => [t.id, { ...t }])),
    phase: "league",
    currentMatchday: 1,
    fixtures,
    table: computeLeagueTable(teams, fixtures),
    rounds: { playoff: [], r16: [], qf: [], sf: [], final: [] },
    championId: null,
    userEliminated: false,
    achievements: [],
    createdAt: new Date().toISOString(),
  };
}
function checkRevision(state, revision) {
  if (revision !== undefined && revision !== state.revision)
    throw Error(
      "Season changed while this match was open; reload the saved state",
    );
}
export function recordLeagueResult(
  state,
  fixtureId,
  result,
  { revision } = {},
) {
  checkRevision(state, revision);
  if (state.phase !== "league") throw Error("The league phase is closed");
  if (
    !score(result.homeGoals) ||
    !score(result.awayGoals) ||
    !["gameplay", "game-simulation"].includes(result.source)
  )
    throw Error("Invalid game result or provenance");
  const next = structuredClone(state),
    f = next.fixtures.find((f) => f.id === fixtureId);
  if (!f || f.matchday !== state.currentMatchday || f.played)
    throw Error("The fixture is not open for this matchday");
  Object.assign(f, result, { played: true });
  next.table = computeLeagueTable(Object.values(next.teams), next.fixtures);
  if (
    next.fixtures
      .filter((f) => f.matchday === state.currentMatchday)
      .every((f) => f.played)
  ) {
    if (next.currentMatchday < 8) next.currentMatchday++;
    else {
      next.phase = "playoff";
      next.rounds.playoff = seededPlayoffs(next.table, { seed: next.seed });
      const row = next.table.find((r) => r.teamId === next.userTeamId);
      next.userEliminated = row.position > 24;
      if (row.position <= 8) next.achievements.push("direct-r16");
      else if (row.position <= 24) next.achievements.push("playoff-qualified");
    }
  }
  next.revision++;
  return next;
}
export function simulateMatchday(state, { includeUser = false } = {}) {
  if (state.phase !== "league") throw Error("No league matchday remains");
  let next = state;
  const rng = seededRandom(state.seed + state.currentMatchday * 131);
  const pending = state.fixtures.filter(
    (f) =>
      f.matchday === state.currentMatchday &&
      !f.played &&
      (includeUser ||
        (f.homeId !== state.userTeamId && f.awayId !== state.userTeamId)),
  );
  for (const f of pending)
    next = recordLeagueResult(
      next,
      f.id,
      simulateGame(state.teams[f.homeId], state.teams[f.awayId], rng),
    );
  return next;
}
export function recordKnockoutLeg(
  state,
  tieId,
  legIndex,
  result,
  { revision } = {},
) {
  checkRevision(state, revision);
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No knockout round is open");
  const next = structuredClone(state),
    tie = next.rounds[next.phase].find((t) => t.id === tieId);
  if (
    !tie ||
    !Number.isInteger(legIndex) ||
    !tie.legs[legIndex] ||
    tie.legs
      .slice(0, legIndex)
      .some((leg) => leg.homeGoals === null || leg.awayGoals === null) ||
    tie.legs[legIndex].homeGoals !== null ||
    !score(result.homeGoals) ||
    !score(result.awayGoals) ||
    !["gameplay", "game-simulation"].includes(result.source)
  )
    throw Error("Invalid or already completed knockout leg");
  Object.assign(tie.legs[legIndex], result);
  next.revision++;
  return next;
}
export function recordKnockoutExtraTime(
  state,
  tieId,
  result,
  { revision } = {},
) {
  checkRevision(state, revision);
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No knockout round is open");
  const next = structuredClone(state),
    tie = next.rounds[next.phase].find((t) => t.id === tieId);
  if (
    !tie ||
    resolveTie(tie).needs !== "extra-time" ||
    !score(result.home) ||
    !score(result.away) ||
    !["gameplay", "game-simulation"].includes(result.source)
  )
    throw Error("Extra time is not open or its result is invalid");
  tie.extraTime = {
    home: result.home,
    away: result.away,
    source: result.source,
  };
  tie.winnerId = resolveTie(tie).winnerId;
  next.revision++;
  return next;
}
export function recordKnockoutPenalties(
  state,
  tieId,
  result,
  { revision } = {},
) {
  checkRevision(state, revision);
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No knockout round is open");
  const next = structuredClone(state),
    tie = next.rounds[next.phase].find((t) => t.id === tieId);
  if (
    !tie ||
    resolveTie(tie).needs !== "penalties" ||
    result.source !== "gameplay" ||
    !Array.isArray(result.attempts) ||
    result.attempts.length > 200
  )
    throw Error("Shootout is not open or result is invalid");
  const kicks = shootoutResult(result.attempts),
    last = tie.legs[tie.legs.length - 1],
    reverse = last.homeId !== tie.homeId;
  const expected = reverse ? [kicks.score[1], kicks.score[0]] : kicks.score;
  if (
    kicks.winner === null ||
    result.home !== expected[0] ||
    result.away !== expected[1]
  )
    throw Error("Shootout score disagrees with actual completed kicks");
  tie.penalties = {
    home: result.home,
    away: result.away,
    source: result.source,
    attempts: structuredClone(result.attempts),
    firstTeamId: last.homeId,
  };
  tie.winnerId = resolveTie(tie).winnerId;
  next.revision++;
  return next;
}
export function simulateKnockoutRound(state) {
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No knockout round is open");
  const next = structuredClone(state),
    rng = seededRandom(state.seed + state.revision * 53);
  next.rounds[next.phase] = next.rounds[next.phase].map((t) =>
    simulateTie(t, next.teams, rng),
  );
  next.revision++;
  return progressSeason(next);
}
export function progressSeason(state) {
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No completed knockout round can advance");
  const ties = state.rounds[state.phase];
  if (!ties.length || ties.some((t) => !resolveTie(t).complete))
    throw Error(
      "Resolve every leg, extra-time period and shootout before advancing",
    );
  const next = structuredClone(state),
    winnerIds = ties.map((t) => resolveTie(t).winnerId);
  const userWasInRound = ties.some((t) =>
    [t.homeId, t.awayId].includes(state.userTeamId),
  );
  if (userWasInRound && !winnerIds.includes(state.userTeamId))
    next.userEliminated = true;
  if (state.phase === "playoff") {
    next.rounds.r16 = seededRoundOf16(next.table, ties, { seed: next.seed });
    next.phase = "r16";
  } else if (state.phase === "final") {
    next.championId = winnerIds[0];
    next.phase = "complete";
    if (next.championId === next.userTeamId) next.achievements.push("champion");
  } else {
    const target =
      state.phase === "r16" ? "qf" : state.phase === "qf" ? "sf" : "final";
    next.rounds[target] = advanceKnockout(ties, state.phase);
    next.phase = target;
    if (winnerIds.includes(state.userTeamId))
      next.achievements.push("reached-" + target);
  }
  next.revision++;
  return next;
}
export function validateSeason(state) {
  if (
    state?.version !== 1 ||
    !Number.isInteger(state.revision) ||
    state.revision < 0 ||
    !["league", "playoff", "r16", "qf", "sf", "final", "complete"].includes(
      state.phase,
    ) ||
    !Number.isInteger(state.currentMatchday) ||
    state.currentMatchday < 1 ||
    state.currentMatchday > 8 ||
    typeof state.season !== "string" ||
    typeof state.venue !== "string" ||
    !state.teams ||
    !state.rounds
  )
    throw Error("Invalid saved season");
  const teams = Object.values(state.teams);
  validateDraw(teams, state.fixtures, {
    associationLimits: state.associationLimits,
  });
  state.fixtures.forEach(checkDismissals);
  const recoveredTable = computeLeagueTable(teams, state.fixtures);
  if (JSON.stringify(recoveredTable) !== JSON.stringify(state.table))
    throw Error("Saved league table disagrees with recorded results");
  if (
    state.phase !== "league" &&
    state.fixtures.some((fixture) => !fixture.played)
  )
    throw Error("Knockout phase requires every league fixture to be completed");
  if (!state.teams[state.userTeamId])
    throw Error("Saved player club is missing");
  for (const phase of ["playoff", "r16", "qf", "sf", "final"]) {
    if (!Array.isArray(state.rounds[phase]))
      throw Error("Invalid saved bracket");
    const used = new Set();
    for (const tie of state.rounds[phase]) {
      if (
        tie.round !== phase ||
        !state.teams[tie.homeId] ||
        !state.teams[tie.awayId] ||
        tie.homeId === tie.awayId ||
        used.has(tie.homeId) ||
        used.has(tie.awayId) ||
        tie.legs.length !== (phase === "final" ? 1 : 2)
      )
        throw Error("Invalid bracket participant or leg count");
      tie.legs.forEach(checkDismissals);
      used.add(tie.homeId);
      used.add(tie.awayId);
      resolveTie(tie);
    }
  }
  if (state.phase === "complete") {
    if (
      state.rounds.final.length !== 1 ||
      resolveTie(state.rounds.final[0]).winnerId !== state.championId
    )
      throw Error("Invalid saved champion");
  }
  return state;
}
