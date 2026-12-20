const numericId = (value) => /^\d{1,12}$/.test(String(value || ""));
export function recentNationalMatches(schedule, team, year, now = Date.now()) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return [];
  return (schedule?.events || [])
    .filter((event) => {
      const competition = event.competitions?.find((c) =>
        c.competitors?.some((p) => String(p.team?.id) === team),
      );
      const date = Date.parse(event.date);
      return (
        numericId(event.id) &&
        competition?.status?.type?.completed === true &&
        Number.isFinite(date) &&
        date <= now &&
        new Date(date).getUTCFullYear() === year
      );
    })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 3)
    .map((event) => ({ id: String(event.id), date: event.date }));
}
export function addVerifiedShirtNumbers(
  roster,
  summary,
  event,
  team,
  now = Date.now(),
) {
  const competition = summary?.header?.competitions?.find((c) =>
    c.competitors?.some((p) => String(p.team?.id) === team),
  );
  const date = Date.parse(competition?.date);
  if (
    String(summary?.header?.id) !== event.id ||
    competition?.status?.type?.completed !== true ||
    !Number.isFinite(date) ||
    date > now ||
    date !== Date.parse(event.date)
  )
    return roster;
  const rows = summary.rosters?.find(
    (r) => String(r.team?.id) === team,
  )?.roster;
  if (!Array.isArray(rows)) return roster;
  const numbers = new Map(),
    seen = new Set();
  for (const row of rows) {
    if (!numericId(row.athlete?.id) || !/^[1-9]\d?$/.test(String(row.jersey)))
      continue;
    const id = String(row.athlete.id),
      number = Number(row.jersey);
    if (numbers.has(id) || seen.has(number)) return roster;
    numbers.set(id, number);
    seen.add(number);
  }
  const source = {
    type: "match-lineup",
    teamId: team,
    eventId: event.id,
    date: competition.date,
    url: "https://www.espn.com/soccer/match/_/gameId/" + event.id,
  };
  let added = 0;
  const players = roster.players.map((player) => {
    if (player.number !== null || !numbers.has(player.id)) return player;
    added++;
    return { ...player, number: numbers.get(player.id), numberSource: source };
  });
  return added ? { ...roster, players } : roster;
}
