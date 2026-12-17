import {
  validatePool,
  validateDraw,
  createSeason,
  validateSeason,
} from "./core.js";
export function validateSourcePool(pool) {
  if (
    pool?.version !== 1 ||
    pool.competitionId !== "uefa.champions" ||
    pool.season !== "2026–27" ||
    pool.venue !== "Estadio Metropolitano, Madrid" ||
    !pool.source?.standingsUrl?.startsWith("https://standings.uefa.com/") ||
    pool.source?.drawUrl !==
      "https://en.wikipedia.org/w/index.php?oldid=1390714046" ||
    !pool.source?.venueUrl?.startsWith("https://www.uefa.com/") ||
    !Number.isFinite(Date.parse(pool.source.retrievedAt))
  )
    throw Error("Invalid sourced competition pool");
  validatePool(pool.teams);
  validateDraw(pool.teams, pool.fixtures);
  if (
    new Set(pool.teams.map((t) => t.uefaId)).size !== 36 ||
    pool.teams.some((t) => !/^\d+$/.test(t.id) || !/^\d+$/.test(t.uefaId))
  )
    throw Error("Invalid source club mapping");
  if (
    pool.fixtures.some(
      (f) =>
        f.played !== false ||
        f.homeGoals !== null ||
        f.awayGoals !== null ||
        !/^202[67]-\d\d-\d\d$/.test(f.date) ||
        !Number.isFinite(Date.parse(f.date)) ||
        new Date(f.date).toISOString().slice(0, 10) !== f.date,
    )
  )
    throw Error("Invalid source fixture state");
  if (!pool.teams.some((t) => t.id === pool.titleHolderId && t.pot === 1))
    throw Error("Source titleholder missing");
  return pool;
}
export function createSourceSeason(pool, userTeamId, seed) {
  validateSourcePool(pool);
  const season = createSeason(pool.teams, {
    userTeamId,
    seed,
    season: pool.season,
    venue: pool.venue,
    fixtures: pool.fixtures,
  });
  season.sourcePool = {
    ...pool.source,
    competitionId: pool.competitionId,
    titleHolderId: pool.titleHolderId,
  };
  return validateSeason(season);
}
