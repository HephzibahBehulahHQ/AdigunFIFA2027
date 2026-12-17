import {
  chooseMatchSquad,
  validateSelection,
} from "../../server/football-provider.mjs";

export async function attractSelection(storage, request = fetch) {
  try {
    const saved = validateSelection(
      JSON.parse(storage.getItem("adigunfifa2027:real-match") || "null"),
    );
    // Campaign/saved-match state is never used by the exhibition director.
    const { ucl, training, ...selection } = saved;
    return selection;
  } catch {}
  const read = async (action, params = {}) => {
    const response = await request(
      "/api/football?" +
        new URLSearchParams({ action, league: "eng.1", ...params }),
      { signal: AbortSignal.timeout(20000) },
    );
    const value = await response.json();
    if (!response.ok || !value.source || !value.retrievedAt || !value.data)
      throw Error("The sourced football backdrop is unavailable");
    return value;
  };
  const teams = await read("teams"),
    home = teams.data.find((t) => t.id === "359") || teams.data[0],
    away =
      teams.data.find((t) => t.id === "363" && t.id !== home?.id) ||
      teams.data.find((t) => t.id !== home?.id);
  if (!home || !away)
    throw Error("Two sourced football teams are required for the backdrop");
  const [h, a] = await Promise.all([
    read("roster", { team: home.id }),
    read("roster", { team: away.id }),
  ]);
  return validateSelection({
    version: 1,
    competition: { id: "eng.1", name: "English Premier League" },
    home: { ...home, ...chooseMatchSquad(h.data) },
    away: { ...away, ...chooseMatchSquad(a.data) },
    formation: "4-3-3",
    retrievedAt: teams.retrievedAt,
    source: teams.source,
    seasons: [h.data.season, a.data.season],
  });
}

export function createAttractDirector() {
  let actionAt = -Infinity;
  return (match, elapsed) => {
    const p = match.players[match.controlled],
      direction = match.attackDirection(p.team),
      ownsBall = match.ball.owner === p.id,
      target = ownsBall ? { x: direction * 52.5, z: 0 } : match.ball,
      dx = target.x - p.x,
      dz = target.z - p.z,
      distance = Math.hypot(dx, dz) || 1;
    if (ownsBall && elapsed - actionAt > 3) {
      if (p.x * direction > 22) {
        match.action("shoot", 0.75);
        actionAt = elapsed;
      } else if (elapsed - actionAt > 6) {
        match.action("pass");
        actionAt = elapsed;
      }
    }
    return { x: dx / distance, z: dz / distance, sprint: ownsBall };
  };
}

export function createBackdropBudget(maximum = 1) {
  let ratio = maximum,
    slow = 0,
    healthy = 0;
  return {
    sample(interval) {
      if (!Number.isFinite(interval) || interval <= 0) return ratio;
      slow = interval > 85 ? slow + 1 : 0;
      healthy = interval < 60 ? healthy + 1 : 0;
      if (slow >= 4) {
        ratio = Math.max(maximum * 0.6, ratio * 0.8);
        slow = 0;
      } else if (healthy >= 120) {
        ratio = Math.min(maximum, ratio + maximum * 0.1);
        healthy = 0;
      }
      return ratio;
    },
  };
}

export let openingSelection = null;
export async function prepareOpeningSelection(storage) {
  openingSelection = await attractSelection(storage);
}
