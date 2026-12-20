import { unavailable, eligibleRoster, checkDismissals } from "./suspensions.js";
import {
  validateSeason,
  recordLeagueResult,
  recordKnockoutLeg,
  recordKnockoutExtraTime,
  recordKnockoutPenalties,
  simulateTie,
  seededRandom,
  resolveTie,
} from "./core.js";
import {
  chooseMatchSquad,
  validateSelection,
} from "../../server/football-provider.mjs";
export function pendingPlayerFixture(state) {
  validateSeason(state);
  if (state.phase === "complete") return null;
  if (state.phase !== "league") {
    const tie = state.rounds[state.phase].find((t) =>
      [t.homeId, t.awayId].includes(state.userTeamId),
    );
    if (!tie) return null;
    const legIndex = tie.legs.findIndex((leg) => leg.homeGoals === null);
    if (legIndex < 0) {
      const needs = resolveTie(tie).needs;
      if (!["extra-time", "penalties"].includes(needs)) return null;
      const last = tie.legs[tie.legs.length - 1];
      return {
        ...last,
        id: tie.id + "-" + needs,
        round: state.phase,
        tieId: tie.id,
        legIndex: tie.legs.length - 1,
        stage: needs,
      };
    }
    return {
      ...tie.legs[legIndex],
      id: tie.id + "-leg-" + legIndex,
      round: state.phase,
      tieId: tie.id,
      legIndex,
    };
  }
  return (
    state.fixtures.find(
      (f) =>
        f.matchday === state.currentMatchday &&
        !f.played &&
        [f.homeId, f.awayId].includes(state.userTeamId),
    ) || null
  );
}
export async function prepareSeasonMatch(state, readData) {
  const fixture = pendingPlayerFixture(state);
  if (!fixture) throw Error("No player fixture is open.");
  const league = "uefa.champions";
  const catalogue = await readData("teams", { league });
  const home = catalogue.data.find((t) => t.id === fixture.homeId),
    away = catalogue.data.find((t) => t.id === fixture.awayId);
  if (!home || !away)
    throw Error(
      "These saved clubs could not be verified in the real Champions League catalogue. No substitute clubs were generated.",
    );
  const [h, a] = await Promise.all([
    readData("roster", { league, team: home.id }),
    readData("roster", { league, team: away.id }),
  ]);
  if (
    h.data?.teamId !== home.id ||
    a.data?.teamId !== away.id ||
    h.data?.league !== league ||
    a.data?.league !== league
  )
    throw Error("Sourced roster does not match this competition fixture.");
  const absences = unavailable(state, fixture);
  const selection = {
    version: 1,
    competition: { id: league, name: "UEFA Champions League" },
    home: {
      ...home,
      ...chooseMatchSquad(eligibleRoster(h.data, absences), "4-3-3"),
    },
    away: {
      ...away,
      ...chooseMatchSquad(eligibleRoster(a.data, absences), "4-3-3"),
    },
    formation: "4-3-3",
    controlledTeam: state.userTeamId === fixture.awayId ? 1 : 0,
    retrievedAt: catalogue.retrievedAt,
    source: catalogue.source,
    seasons: [h.data.season, a.data.season],
    ucl: {
      ...(fixture.stage === "extra-time" && fixture.cautions?.length
        ? { regulationBookings: fixture.cautions.map((c) => c.playerId) }
        : {}),
      seasonId: state.id,
      revision: state.revision,
      fixtureId: fixture.id,
      homeId: fixture.homeId,
      awayId: fixture.awayId,
      ...(fixture.tieId
        ? {
            round: fixture.round,
            tieId: fixture.tieId,
            legIndex: fixture.legIndex,
            ...(fixture.stage ? { stage: fixture.stage } : {}),
          }
        : {}),
    },
  };
  validateSelection(selection);
  return selection;
}
export function applySeasonMatch(state, ticket, result) {
  validateSeason(state);
  const fixture = pendingPlayerFixture(state);
  if (
    !ticket ||
    ticket.seasonId !== state.id ||
    ticket.revision !== state.revision ||
    !fixture ||
    fixture.id !== ticket.fixtureId ||
    fixture.homeId !== ticket.homeId ||
    fixture.awayId !== ticket.awayId ||
    (fixture.tieId &&
      (ticket.round !== fixture.round ||
        ticket.tieId !== fixture.tieId ||
        ticket.legIndex !== fixture.legIndex ||
        ticket.stage !== fixture.stage))
  )
    throw Error(
      "The saved season changed or this fixture was already completed. Its result was not overwritten.",
    );
  const dismissals = structuredClone(result.dismissals ?? []);
  const cautions = structuredClone(result.cautions ?? []);
  checkDismissals({
    ...fixture,
    homeGoals: result.home,
    source: "gameplay",
    dismissals,
    cautions,
  });
  if (
    [...dismissals, ...cautions].some((d) =>
      unavailable(state, fixture).some((p) => p.playerId === d.playerId),
    )
  )
    throw Error("Suspended player cannot appear");
  const report = {
    ...(dismissals.length ? { dismissals } : {}),
    ...(cautions.length ? { cautions } : {}),
  };
  if (fixture.stage === "penalties") {
    const tie = state.rounds[state.phase].find((t) => t.id === fixture.tieId),
      reverse = fixture.homeId !== tie.homeId;
    return recordKnockoutPenalties(
      state,
      fixture.tieId,
      {
        home: reverse ? result.away : result.home,
        away: reverse ? result.home : result.away,
        attempts: result.attempts,
        source: "gameplay",
      },
      { revision: ticket.revision },
    );
  }
  if (fixture.stage === "extra-time") {
    const tie = state.rounds[state.phase].find((t) => t.id === fixture.tieId);
    const reversed = fixture.homeId !== tie.homeId;
    const next = recordKnockoutExtraTime(
      state,
      fixture.tieId,
      {
        home: reversed ? result.away : result.home,
        away: reversed ? result.home : result.away,
        source: "gameplay",
      },
      { revision: ticket.revision },
    );
    if (dismissals.length || cautions.length) {
      const leg = next.rounds[state.phase].find((t) => t.id === fixture.tieId)
        .legs[fixture.legIndex];
      leg.dismissals = [...(leg.dismissals || []), ...dismissals];
      const previous = leg.cautions || [];
      for (const card of cautions) {
        if (
          previous.some(
            (c) => c.playerId === card.playerId && c.teamId === card.teamId,
          )
        )
          leg.dismissals.push({ ...card, reason: "second-yellow" });
      }
      const dismissed = new Set(leg.dismissals.map((d) => d.playerId));
      leg.cautions = [...previous, ...cautions].filter(
        (c) => !dismissed.has(c.playerId),
      );
      checkDismissals(leg);
    }
    return next;
  }
  if (fixture.tieId)
    return recordKnockoutLeg(
      state,
      fixture.tieId,
      fixture.legIndex,
      {
        homeGoals: result.home,
        awayGoals: result.away,
        source: "gameplay",
        ...report,
      },
      { revision: ticket.revision },
    );
  return recordLeagueResult(
    state,
    fixture.id,
    {
      homeGoals: result.home,
      awayGoals: result.away,
      source: "gameplay",
      ...report,
    },
    { revision: ticket.revision },
  );
}

export function simulateOtherKnockoutTies(state) {
  validateSeason(state);
  if (state.phase === "league" || state.phase === "complete")
    throw Error("No knockout round is open");
  const next = structuredClone(state),
    rng = seededRandom(state.seed + state.revision * 53);
  next.rounds[next.phase] = next.rounds[next.phase].map((tie) =>
    [tie.homeId, tie.awayId].includes(state.userTeamId) ||
    resolveTie(tie).complete
      ? tie
      : simulateTie(tie, next.teams, rng),
  );
  next.revision++;
  return next;
}
