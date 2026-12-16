import { validateSeason, recordLeagueResult } from "./core.js";
import {
  chooseLineup,
  validateSelection,
} from "../../server/football-provider.mjs";
export function pendingPlayerFixture(state) {
  validateSeason(state);
  if (state.phase !== "league") return null;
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
  if (!fixture) throw Error("No player league fixture is open.");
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
  const selection = {
    version: 1,
    competition: { id: league, name: "UEFA Champions League" },
    home: { ...home, lineup: chooseLineup(h.data, "4-3-3") },
    away: { ...away, lineup: chooseLineup(a.data, "4-3-3") },
    formation: "4-3-3",
    retrievedAt: catalogue.retrievedAt,
    source: catalogue.source,
    seasons: [h.data.season, a.data.season],
    ucl: {
      seasonId: state.id,
      revision: state.revision,
      fixtureId: fixture.id,
      homeId: fixture.homeId,
      awayId: fixture.awayId,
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
    fixture.awayId !== ticket.awayId
  )
    throw Error(
      "The saved season changed or this fixture was already completed. Its result was not overwritten.",
    );
  return recordLeagueResult(
    state,
    fixture.id,
    { homeGoals: result.home, awayGoals: result.away, source: "gameplay" },
    { revision: ticket.revision },
  );
}
