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
export function checkDismissals(fixture) {
  const list = fixture.dismissals;
  if (list === undefined) return;
  if (
    !Array.isArray(list) ||
    list.length > 8 ||
    fixture.source !== "gameplay" ||
    fixture.homeGoals == null
  )
    throw Error("Invalid dismissal report");
  const seen = new Set();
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
      !["second-yellow", "straight-red"].includes(entry.reason)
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
      for (const leg of tie.legs) if (leg.homeGoals !== null) history.push(leg);
  return [fixture.homeId, fixture.awayId].flatMap((teamId) => {
    const games = history.filter(
      (f) => f.homeId === teamId || f.awayId === teamId,
    );
    const current = fixture.stage ? games.pop() : null;
    return [games.at(-1), current].flatMap(
      (g) => g?.dismissals?.filter((d) => d.teamId === teamId) || [],
    );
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
