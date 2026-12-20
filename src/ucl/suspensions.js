export function dismissalReport(match) {
  return (match.cards || [])
    .filter((c) => c.second || c.reason)
    .map((c) => ({
      teamId: match.teams[Math.floor(c.id / 11)].id,
      playerId: c.externalId,
      name: c.name,
      reason: c.second ? "second-yellow" : "straight-red",
    }));
}
export function cautionReport(match) {
  const dismissed = new Set(dismissalReport(match).map((d) => d.playerId));
  return (match.cards || [])
    .filter((c) => !dismissed.has(c.externalId))
    .map((c) => ({
      teamId: match.teams[Math.floor(c.id / 11)].id,
      playerId: c.externalId,
      name: c.name,
      reason: "yellow",
    }));
}
export function checkDismissals(fixture) {
  const seen = new Set();
  validateReport(fixture, fixture.dismissals, seen, false);
  validateReport(fixture, fixture.cautions, seen, true);
}
function validateReport(fixture, list, seen, yellow) {
  if (list === undefined) return;
  if (
    !Array.isArray(list) ||
    list.length > (yellow ? 34 : 8) ||
    fixture.source !== "gameplay" ||
    fixture.homeGoals == null
  )
    throw Error("Invalid dismissal report");

  for (const entry of list) {
    if (
      !entry ||
      ![fixture.homeId, fixture.awayId].includes(entry.teamId) ||
      typeof entry.playerId !== "string" ||
      !/^\d{1,12}$/.test(entry.playerId) ||
      seen.has(entry.playerId) ||
      typeof entry.name !== "string" ||
      !entry.name.trim() ||
      entry.name.length > 150 ||
      !(yellow
        ? entry.reason === "yellow"
        : ["second-yellow", "straight-red"].includes(entry.reason))
    )
      throw Error("Invalid suspended player");
    seen.add(entry.playerId);
  }
}
// Derive eligibility from results so a reload or match preview never serves a ban.
export function unavailable(state, fixture) {
  if (!fixture) return [];
  const history = state.fixtures
    .filter((f) => f.played)
    .sort((a, b) => a.matchday - b.matchday);
  for (const round of ["playoff", "r16", "qf", "sf", "final"])
    for (const tie of state.rounds[round])
      for (const leg of tie.legs)
        if (leg.homeGoals !== null) history.push({ ...leg, round });
  return [fixture.homeId, fixture.awayId].flatMap((teamId) => {
    const games = history.filter(
      (f) => f.homeId === teamId || f.awayId === teamId,
    );
    const current = fixture.stage ? games.pop() : null;
    const counts = new Map();
    let bans = [];
    let reset = false;
    for (const game of games) {
      if (!reset && ["sf", "final"].includes(game.round)) {
        counts.clear();
        reset = true;
      }
      bans = [];
      for (const card of game.cautions || []) {
        if (card.teamId !== teamId) continue;
        const count = (counts.get(card.playerId) || 0) + 1;
        counts.set(card.playerId, count);
        if (count >= 3 && count % 2 === 1)
          bans.push({ ...card, reason: "accumulation", count });
      }
    }
    return [
      ...bans,
      ...[games.at(-1), current].flatMap(
        (g) => g?.dismissals?.filter((d) => d.teamId === teamId) || [],
      ),
    ];
  });
}
export function eligibleRoster(roster, absences) {
  const banned = new Set(
    absences.filter((d) => d.teamId === roster.teamId).map((d) => d.playerId),
  );
  return {
    ...roster,
    players: roster.players.filter((p) => !banned.has(p.id)),
  };
}
