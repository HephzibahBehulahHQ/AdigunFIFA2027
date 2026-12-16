import { validateSelection } from "../../server/football-provider.mjs";
export const ACTIVE_MATCH_KEY = "adigunfifa2027:active-match:v1";
export function validateMatchSave(s) {
  if (s?.version !== 1 || !s.selection) throw Error("Missing real match save");
  validateSelection(s.selection);
  const finite = (n, min, max) =>
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  if (
    !finite(s.time, 0, 604800) ||
    !finite(s.duration, 1, 10000) ||
    !["easy", "normal", "hard"].includes(s.difficulty) ||
    typeof s.training !== "boolean" ||
    !["playing", "goal", "restart"].includes(s.phase) ||
    !Array.isArray(s.score) ||
    s.score.length !== 2 ||
    s.score.some((n) => !Number.isInteger(n) || n < 0 || n > 200)
  )
    throw Error("Invalid match clock or score");
  if (!Array.isArray(s.players) || s.players.length !== 22)
    throw Error("Invalid saved lineup");
  for (let i = 0; i < 22; i++) {
    const p = s.players[i];
    if (
      p.id !== i ||
      !finite(p.x, -100, 100) ||
      !finite(p.z, -100, 100) ||
      !finite(p.angle, -100, 100) ||
      !finite(p.stamina, 0, 1)
    )
      throw Error("Invalid saved player position");
  }
  if (
    !s.ball ||
    !finite(s.ball.x, -100, 100) ||
    !finite(s.ball.z, -100, 100) ||
    !finite(s.ball.y, 0, 100) ||
    ["vx", "vy", "vz"].some((k) => !finite(s.ball[k], -200, 200)) ||
    !(
      s.ball.owner === null ||
      (Number.isInteger(s.ball.owner) && s.ball.owner >= 0 && s.ball.owner < 22)
    )
  )
    throw Error("Invalid saved ball");
  if (
    !finite(s.ball.cooldown, 0, 60) ||
    ![0, 1].includes(s.ball.last) ||
    !Number.isInteger(s.controlled) ||
    s.controlled < (s.selection.controlledTeam === 1 ? 11 : 0) ||
    s.controlled > (s.selection.controlledTeam === 1 ? 21 : 10)
  )
    throw Error("Invalid saved control state");
  if (
    !s.stats ||
    ["passes", "shots", "tackles", "possession"].some(
      (k) => !finite(s.stats[k], 0, 10000000),
    ) ||
    !finite(s.wait, 0, 60)
  )
    throw Error("Invalid saved match stats");
  if (s.phase === "goal" && ![0, 1].includes(s.kickoff))
    throw Error("Invalid kickoff");
  if (
    s.phase === "restart" &&
    (!s.restart ||
      ![0, 1].includes(s.restart.team) ||
      !finite(s.restart.x, -55, 55) ||
      !finite(s.restart.z, -35, 35) ||
      typeof s.restart.label !== "string" ||
      s.restart.label.length > 100)
  )
    throw Error("Invalid restart");
  return s;
}
export function readActiveMatch(storage) {
  try {
    const raw = storage.getItem(ACTIVE_MATCH_KEY);
    return raw ? validateMatchSave(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
export function captureMatch(match) {
  if (!match.selection || match.phase === "finished") return null;
  return validateMatchSave({
    version: 1,
    controlled: match.controlled,
    selection: match.selection,
    duration: match.duration,
    difficulty: match.difficulty,
    training: match.training,
    time: match.time,
    phase: match.phase,
    score: [...match.score],
    wait: Math.max(0, match.wait),
    kickoff: match.kickoff ?? 0,
    restart: match.restart ? { ...match.restart } : null,
    ball: { ...match.ball },
    stats: { ...match.stats },
    players: match.players.map((p) => ({
      id: p.id,
      x: p.x,
      z: p.z,
      angle: p.angle,
      stamina: p.stamina,
    })),
    savedAt: new Date().toISOString(),
  });
}
export function restoreMatch(match, snapshot) {
  const s = validateMatchSave(snapshot);
  match.time = s.time;
  match.phase = s.phase;
  match.score = [...s.score];
  match.wait = s.wait;
  match.kickoff = s.kickoff;
  match.restart = s.restart ? { ...s.restart } : null;
  match.ball = { ...s.ball };
  match.lastOwner = s.ball.owner;
  match.stats = { ...s.stats };
  for (const p of s.players) Object.assign(match.players[p.id], p);
  match.controlled = s.controlled;
  return match;
}
