import { UCLState, UCLFixture, KnockoutTie } from "./types";
import { UCL_TEAMS, TEAMS_BY_ID, potsByNumber } from "./teams";
import { generateSwissFixtures, matchdayFixtures } from "./fixtures";
import { computeTable, qualifiedDirect, qualifiedPlayoff } from "./table";
import { simulateMatch } from "./simulate";
import {
  buildPlayoffs,
  buildR16,
  buildQF,
  buildSF,
  buildFinal,
  resolveTie,
} from "./knockout";

export function createInitialState(userTeamId: string): UCLState {
  const fixtures = generateSwissFixtures();
  return {
    phase: "league",
    season: "2026/27",
    userTeamId,
    pots: potsByNumber(),
    teams: TEAMS_BY_ID,
    fixtures,
    currentMatchday: 1,
    table: computeTable(fixtures),
    playoffs: [],
    r16: [],
    qf: [],
    sf: [],
    final: null,
    championId: null,
    userEliminated: false,
    userMatchPlayed: {},
  };
}

export function simulateMatchday(state: UCLState, matchday: number): UCLState {
  const fixtures = state.fixtures.map((f) => {
    if (f.matchday !== matchday || f.played) return f;
    const home = TEAMS_BY_ID[f.homeId];
    const away = TEAMS_BY_ID[f.awayId];
    if (!home || !away) return f;
    const res = simulateMatch(
      home.rating,
      away.rating,
      home.coefficient,
      away.coefficient,
    );
    return {
      ...f,
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
      played: true,
      isUserMatch:
        f.homeId === state.userTeamId || f.awayId === state.userTeamId,
    };
  });
  return { ...state, fixtures, table: computeTable(fixtures) };
}

export function simulateRestOfMatchday(
  state: UCLState,
  matchday: number,
  userFixtureId: string,
): UCLState {
  const fixtures = state.fixtures.map((f) => {
    if (f.matchday !== matchday || f.played || f.id === userFixtureId) return f;
    const home = TEAMS_BY_ID[f.homeId];
    const away = TEAMS_BY_ID[f.awayId];
    if (!home || !away) return f;
    const res = simulateMatch(
      home.rating,
      away.rating,
      home.coefficient,
      away.coefficient,
    );
    return {
      ...f,
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
      played: true,
    };
  });
  return { ...state, fixtures, table: computeTable(fixtures) };
}

export function advanceToNextMatchday(state: UCLState): UCLState {
  if (state.currentMatchday >= 8) {
    // League phase complete → build playoffs
    const table = computeTable(state.fixtures);
    const direct = qualifiedDirect(table);
    const playoffTeams = qualifiedPlayoff(table);
    const playoffs = buildPlayoffs(playoffTeams);
    const userEliminated =
      !direct.includes(state.userTeamId) &&
      !playoffTeams.includes(state.userTeamId);
    return {
      ...state,
      phase: "playoff",
      table,
      playoffs,
      userEliminated,
    };
  }
  return { ...state, currentMatchday: state.currentMatchday + 1 };
}

export function simulatePlayoffs(state: UCLState): UCLState {
  const playoffs = state.playoffs.map((t) => resolveTie(t));
  const winners = playoffs.map((t) => t.winnerId!);
  const direct = qualifiedDirect(state.table);
  const r16 = buildR16(direct, winners);
  const userAlive =
    winners.includes(state.userTeamId) || direct.includes(state.userTeamId);
  return {
    ...state,
    phase: "r16",
    playoffs,
    r16,
    userEliminated: !userAlive,
  };
}

export function simulateR16(state: UCLState): UCLState {
  const r16 = state.r16.map((t) => resolveTie(t));
  const winners = r16.map((t) => t.winnerId!);
  const qf = buildQF(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: "qf", r16, qf, userEliminated: !userAlive };
}

export function simulateQF(state: UCLState): UCLState {
  const qf = state.qf.map((t) => resolveTie(t));
  const winners = qf.map((t) => t.winnerId!);
  const sf = buildSF(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: "sf", qf, sf, userEliminated: !userAlive };
}

export function simulateSF(state: UCLState): UCLState {
  const sf = state.sf.map((t) => resolveTie(t));
  const winners = sf.map((t) => t.winnerId!);
  const final = buildFinal(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: "final", sf, final, userEliminated: !userAlive };
}

export function simulateFinal(state: UCLState): UCLState {
  if (!state.final) return state;
  const final = resolveTie(state.final);
  return {
    ...state,
    phase: "complete",
    final,
    championId: final.winnerId,
  };
}

export function findUserFixture(
  state: UCLState,
  matchday: number,
): UCLFixture | undefined {
  return state.fixtures.find(
    (f) =>
      f.matchday === matchday &&
      (f.homeId === state.userTeamId || f.awayId === state.userTeamId),
  );
}
