import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateLeagueDraw,
  validateDraw,
  validatePool,
  computeLeagueTable,
  createTie,
  resolveTie,
  seededPlayoffs,
  createSeason,
  simulateMatchday,
  simulateKnockoutRound,
  recordLeagueResult,
  recordKnockoutLeg,
  validateSeason,
  progressSeason,
} from "../src/ucl/core.js";
const pool = () =>
  Array.from({ length: 36 }, (_, i) => ({
    id: String(i + 1),
    name: "Synthetic test club " + (i + 1),
    country: "Test association " + (i % 9),
    pot: Math.floor(i / 9) + 1,
    coefficient: 100 - i,
  }));
for (let seed = 1; seed <= 12; seed++)
  test(`draw seed ${seed}: 144 games, 8 complete days, 4H/4A, every pot and no repeated opponent`, () => {
    const teams = pool(),
      fixtures = generateLeagueDraw(teams, { seed });
    assert.equal(fixtures.length, 144);
    assert.ok(validateDraw(teams, fixtures));
    for (const team of teams) {
      const games = fixtures.filter((f) =>
        [f.homeId, f.awayId].includes(team.id),
      );
      assert.equal(games.length, 8);
      assert.equal(
        new Set(games.map((f) => (f.homeId === team.id ? f.awayId : f.homeId)))
          .size,
        8,
      );
      assert.equal(games.filter((f) => f.homeId === team.id).length, 4);
      assert.equal(new Set(games.map((f) => f.matchday)).size, 8);
    }
  });
test("the same seed and data reproduce the same draw", () =>
  assert.deepEqual(
    generateLeagueDraw(pool(), { seed: 13 }),
    generateLeagueDraw(pool(), { seed: 13 }),
  ));
test("eight clubs from one association are rejected under the standard restrictions", () => {
  const teams = pool();
  for (let i = 0; i < 8; i++) teams[i].country = "England";
  assert.throws(() => validatePool(teams), /pot|association/);
});
test("an explicit custom rule relaxation is distinct from a standard draw", () => {
  const teams = pool();
  for (const t of teams) t.country = "Same test association";
  assert.throws(() => generateLeagueDraw(teams));
  const fixtures = generateLeagueDraw(teams, {
    associationLimits: false,
    seed: 3,
  });
  assert.ok(validateDraw(teams, fixtures, { associationLimits: false }));
});
for (const mutate of [
  (f) => f.pop(),
  (f) => (f[1] = { ...f[0] }),
  (f) => (f[0].matchday = 0),
  (f) => (f[0].awayId = f[0].homeId),
])
  test(
    "invalid or skipped fixtures cannot pass acceptance: " + mutate.toString(),
    () => {
      const teams = pool(),
        fixtures = generateLeagueDraw(teams);
      mutate(fixtures);
      assert.throws(() => validateDraw(teams, fixtures));
    },
  );
test("wins/draws/goals and away wins are computed from actual recorded game results", () => {
  const teams = pool().slice(0, 3),
    fixtures = [
      {
        id: "a",
        homeId: "1",
        awayId: "2",
        homeGoals: 2,
        awayGoals: 1,
        played: true,
      },
      {
        id: "b",
        homeId: "2",
        awayId: "3",
        homeGoals: 0,
        awayGoals: 3,
        played: true,
      },
      {
        id: "c",
        homeId: "3",
        awayId: "1",
        homeGoals: 1,
        awayGoals: 1,
        played: true,
      },
    ];
  const table = computeLeagueTable(teams, fixtures);
  assert.equal(table[0].teamId, "3");
  assert.equal(table[0].points, 4);
  assert.equal(table[0].gd, 3);
  assert.equal(table[0].awayWins, 1);
  assert.equal(table[1].teamId, "1");
  assert.equal(table[1].points, 4);
  assert.equal(table[2].points, 0);
});
test("opponent strength tiebreak totals include collective points/GD/goals", () => {
  const teams = pool().slice(0, 4),
    fixtures = [
      {
        id: "a",
        homeId: "1",
        awayId: "2",
        homeGoals: 1,
        awayGoals: 0,
        played: true,
      },
      {
        id: "b",
        homeId: "3",
        awayId: "4",
        homeGoals: 1,
        awayGoals: 0,
        played: true,
      },
      {
        id: "c",
        homeId: "2",
        awayId: "4",
        homeGoals: 2,
        awayGoals: 0,
        played: true,
      },
    ];
  const table = computeLeagueTable(teams, fixtures);
  const one = table.find((r) => r.teamId === "1"),
    three = table.find((r) => r.teamId === "3");
  assert.equal(one.opponentsPoints, 3);
  assert.equal(three.opponentsPoints, 0);
  assert.ok(table.indexOf(one) < table.indexOf(three));
});
test("no away-goals tiebreak is used after equal aggregates", () => {
  const tie = createTie("A", "B", "r16");
  Object.assign(tie.legs[0], { homeGoals: 1, awayGoals: 0 });
  Object.assign(tie.legs[1], { homeGoals: 2, awayGoals: 1 });
  const r = resolveTie(tie);
  assert.equal(r.complete, false);
  assert.equal(r.needs, "extra-time");
  assert.deepEqual(r.aggregate, [2, 2]);
});
test("extra-time and penalties resolve the original clubs in a two-leg tie", () => {
  const tie = createTie("A", "B", "r16");
  for (const leg of tie.legs)
    Object.assign(leg, { homeGoals: 0, awayGoals: 0 });
  tie.extraTime = { home: 1, away: 1 };
  assert.equal(resolveTie(tie).needs, "penalties");
  tie.penalties = { home: 5, away: 4 };
  assert.equal(resolveTie(tie).winnerId, "A");
  tie.penalties = { home: 4, away: 4 };
  assert.throws(() => resolveTie(tie), /one winner/);
});
test("the final is one neutral fixture rather than a two-leg tie", () => {
  const tie = createTie("A", "B", "final");
  assert.equal(tie.legs.length, 1);
  Object.assign(tie.legs[0], { homeGoals: 2, awayGoals: 1 });
  assert.equal(resolveTie(tie).winnerId, "A");
});
test("playoff seeding gives ranks 9-16 the home second leg against 17-24", () => {
  const table = pool().map((t, i) => ({
    teamId: t.id,
    position: i + 1,
    played: 8,
  }));
  const ties = seededPlayoffs(table, { seed: 1 });
  assert.equal(ties.length, 8);
  assert.equal(new Set(ties.flatMap((t) => [t.homeId, t.awayId])).size, 16);
  for (const t of ties) {
    assert.ok(Number(t.homeId) >= 17 && Number(t.homeId) <= 24);
    assert.ok(Number(t.legs[1].homeId) >= 9 && Number(t.legs[1].homeId) <= 16);
  }
});
test("a season begins without invented results or achievements", () => {
  const s = createSeason(pool(), {
    userTeamId: "1",
    seed: 7,
    season: "Test season",
    venue: "Test neutral venue",
  });
  assert.equal(s.fixtures.filter((f) => f.played).length, 0);
  assert.deepEqual(s.achievements, []);
  assert.equal(s.phase, "league");
  assert.equal(s.championId, null);
});
test("simulate the other fixtures leaves the actual player match open", () => {
  const s = createSeason(pool(), {
    userTeamId: "1",
    seed: 7,
    season: "Test season",
    venue: "Test neutral venue",
  });
  const next = simulateMatchday(s);
  assert.equal(next.fixtures.filter((f) => f.played).length, 17);
  assert.equal(next.currentMatchday, 1);
  const f = next.fixtures.find((f) => f.matchday === 1 && !f.played);
  assert.ok([f.homeId, f.awayId].includes("1"));
  const complete = recordLeagueResult(
    next,
    f.id,
    { homeGoals: 2, awayGoals: 0, source: "gameplay" },
    { revision: next.revision },
  );
  assert.equal(complete.currentMatchday, 2);
  assert.equal(s.fixtures.filter((f) => f.played).length, 0);
});
test("stale and duplicate results cannot overwrite season progress", () => {
  const s = createSeason(pool(), {
      userTeamId: "1",
      season: "Test season",
      venue: "Test neutral venue",
    }),
    f = s.fixtures[0];
  const next = recordLeagueResult(s, f.id, {
    homeGoals: 2,
    awayGoals: 1,
    source: "gameplay",
  });
  assert.throws(() =>
    recordLeagueResult(next, f.id, {
      homeGoals: 0,
      awayGoals: 0,
      source: "gameplay",
    }),
  );
  assert.throws(
    () =>
      recordLeagueResult(
        next,
        next.fixtures.find((x) => !x.played && x.matchday === 1).id,
        { homeGoals: 0, awayGoals: 0, source: "gameplay" },
        { revision: 0 },
      ),
    /changed/,
  );
});
test("every league day and knockout round advances to one actual champion", () => {
  let s = createSeason(pool(), {
    userTeamId: "1",
    seed: 11,
    season: "Test season",
    venue: "Test neutral venue",
  });
  for (let i = 0; i < 8; i++) s = simulateMatchday(s, { includeUser: true });
  assert.equal(s.fixtures.filter((f) => f.played).length, 144);
  assert.equal(s.phase, "playoff");
  assert.deepEqual(
    s.table.slice(0, 8).map((r) => r.qualification),
    Array(8).fill("r16"),
  );
  assert.equal(s.table.filter((r) => r.qualification === "playoff").length, 16);
  for (const round of ["playoff", "r16", "qf", "sf", "final"]) {
    assert.equal(s.phase, round);
    s = simulateKnockoutRound(s);
    validateSeason(s);
  }
  assert.equal(s.phase, "complete");
  assert.ok(s.teams[s.championId]);
  assert.equal(s.rounds.final.length, 1);
  assert.equal(resolveTie(s.rounds.final[0]).winnerId, s.championId);
});
test("JSON recovery preserves a real in-progress season", () => {
  const s = simulateMatchday(
    createSeason(pool(), {
      userTeamId: "1",
      season: "Test season",
      venue: "Test neutral venue",
    }),
  );
  const restored = validateSeason(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.fixtures.filter((f) => f.played).length, 17);
  assert.equal(restored.revision, s.revision);
});
test("corrupt fixture/club/champion records are rejected on recovery", () => {
  const s = createSeason(pool(), {
    userTeamId: "1",
    season: "Test season",
    venue: "Test neutral venue",
  });
  const corrupt = structuredClone(s);
  corrupt.fixtures[0].homeId = "unknown";
  assert.throws(() => validateSeason(corrupt));
  corrupt.fixtures = s.fixtures;
  corrupt.phase = "complete";
  corrupt.championId = "1";
  assert.throws(() => validateSeason(corrupt));
});
test("knockout progression rejects unfinished rounds and premature leg overwrite", () => {
  let s = createSeason(pool(), {
    userTeamId: "1",
    season: "Test season",
    venue: "Test neutral venue",
  });
  for (let i = 0; i < 8; i++) s = simulateMatchday(s, { includeUser: true });
  assert.throws(() => progressSeason(s), /Resolve/);
  const t = s.rounds.playoff[0];
  const next = recordKnockoutLeg(s, t.id, 0, {
    homeGoals: 1,
    awayGoals: 0,
    source: "gameplay",
  });
  assert.throws(() =>
    recordKnockoutLeg(next, t.id, 0, {
      homeGoals: 4,
      awayGoals: 0,
      source: "gameplay",
    }),
  );
});

test("incomplete league tables cannot seed playoffs", () => {
  const table = pool().map((t) => ({ teamId: t.id, played: 7 }));
  assert.throws(() => seededPlayoffs(table), /complete league table/);
});
test("recovery rejects tampered table totals and premature knockout phases", () => {
  const state = createSeason(pool(), {
    userTeamId: "1",
    seed: 7,
    season: "Test season",
    venue: "Test venue",
  });
  const changed = structuredClone(state);
  changed.table[0].points = 99;
  assert.throws(() => validateSeason(changed), /table disagrees/);
  state.phase = "playoff";
  assert.throws(() => validateSeason(state), /every league fixture/);
});

test("league tiebreaks reject malformed disciplinary points and unsafe totals", () => {
  const teams = [{ id: "a" }, { id: "b" }];
  const result = {
    id: "one",
    homeId: "a",
    awayId: "b",
    played: true,
    homeGoals: 0,
    awayGoals: 0,
  };
  for (const value of [
    -1,
    0.5,
    "0",
    Infinity,
    NaN,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.throws(
      () => computeLeagueTable(teams, [{ ...result, homeDisciplinary: value }]),
      /disciplinary/i,
    );
  assert.throws(
    () =>
      computeLeagueTable(teams, [
        { ...result, homeDisciplinary: Number.MAX_SAFE_INTEGER },
        { ...result, id: "two", homeDisciplinary: 1 },
      ]),
    /disciplinary/i,
  );
});
test("unknown coefficients stay unknown while invalid numeric values cannot rank clubs", () => {
  for (const coefficient of [-1, "100", Infinity, NaN]) {
    const teams = pool();
    teams[0].coefficient = coefficient;
    assert.throws(() => validatePool(teams), /coefficient/i);
    assert.throws(() => computeLeagueTable(teams, []), /coefficient/i);
  }
  const teams = pool();
  teams[0].coefficient = null;
  delete teams[1].coefficient;
  assert.ok(validatePool(teams));
  assert.ok(
    computeLeagueTable(teams, []).filter((r) => r.coefficient === null)
      .length === 2,
  );
});
test("import validation rejects invalid pending discipline even when the saved table is unchanged", () => {
  const season = createSeason(pool(), {
    userTeamId: "1",
    season: "Test season",
    venue: "Test venue",
    seed: 2,
  });
  season.fixtures[0].homeDisciplinary = -1;
  assert.throws(() => validateSeason(season), /disciplinary/i);
});
