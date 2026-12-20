import { assignKeeper } from "./keeper-role.js";
import { validateCards } from "./discipline.js";
import { matchWeather } from "./weather.js";
import { substitutionState, restoreSubstitutions } from "./substitutions.js";
import { validateOffsideState } from "./offside.js";
import { validatePenaltySnapshot } from "./shootout-rules.js";
import { validateSelection } from "../../server/football-provider.mjs";
import { validateInMatchPenalty } from "./in-match-penalty.js";
export const ACTIVE_MATCH_KEY = "adigunfifa2027:active-match:v1";
export function validateMatchSave(s) {
  if (s?.version !== 1 || !s.selection) throw Error("Missing real match save");
  validateSelection(s.selection);
  matchWeather(s.weather);
  substitutionState(s.selection, s.substitutions, {
    cards: s.cards,
    time: s.time,
    duration: s.duration,
    half: s.half ?? 1,
  });
  const dismissed = validateCards(s);
  if (s.half !== undefined && ![1, 2].includes(s.half))
    throw Error("Invalid saved match half");
  if (s.firstKickoff !== undefined && ![0, 1].includes(s.firstKickoff))
    throw Error("Invalid saved first kickoff");
  if (
    s.phase === "halftime" &&
    (s.half !== 1 ||
      s.time !== s.duration / 2 ||
      s.training ||
      s.selection.ucl?.stage === "penalties")
  )
    throw Error("Invalid saved halftime interval");
  const finite = (n, min, max) =>
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  if (
    !finite(s.time, 0, 604800) ||
    !finite(s.duration, 1, 10000) ||
    !["easy", "normal", "hard"].includes(s.difficulty) ||
    typeof s.training !== "boolean" ||
    !["playing", "goal", "restart", "halftime"].includes(s.phase) ||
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
    s.lastBoxChallengeAt !== undefined &&
    !finite(s.lastBoxChallengeAt, -1, s.time)
  )
    throw Error("Invalid saved challenge timer");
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
  if (s.selection.ucl?.stage === "penalties") {
    validatePenaltySnapshot(s.shootout, s.score);
    const shot = s.shootout,
      user = s.selection.controlledTeam === 1 ? 1 : 0;
    const expectedControl = shot.turn === user ? shot.taker : shot.keeper;
    const roles = [...s.selection.home.lineup, ...s.selection.away.lineup];
    const eligible = roles
      .map((p, id) => ({ role: p.role, id }))
      .filter((p) => Math.floor(p.id / 11) === shot.turn)
      .sort((a, b) => Number(a.role === "GK") - Number(b.role === "GK"));
    const attemptIndex = Math.floor(
      (shot.attempts.length - (shot.status === "result" ? 1 : 0)) / 2,
    );
    const expectedTaker = eligible[attemptIndex % 11].id;
    if (
      s.controlled !== expectedControl ||
      Math.floor(shot.taker / 11) !== shot.turn ||
      Math.floor(shot.keeper / 11) === shot.turn ||
      shot.taker !== expectedTaker ||
      roles[shot.keeper].role !== "GK" ||
      (shot.status === "aim"
        ? s.ball.owner !== shot.taker
        : s.ball.owner !== null)
    )
      throw Error("Saved shootout participants or ball ownership disagree");
  }
  if (
    s.indirect !== undefined &&
    s.indirect !== null &&
    (![0, 1].includes(s.indirect.team) ||
      !Number.isInteger(s.indirect.takerId) ||
      s.indirect.takerId < 0 ||
      s.indirect.takerId > 21 ||
      Math.floor(s.indirect.takerId / 11) !== s.indirect.team ||
      typeof s.indirect.kicked !== "boolean")
  )
    throw Error("Invalid saved indirect free kick");
  if (
    s.restart?.indirect !== undefined &&
    typeof s.restart.indirect !== "boolean"
  )
    throw Error("Invalid saved restart kind");
  validateOffsideState(s.offside);
  validateInMatchPenalty(s.restart, s, dismissed);
  if (
    s.nextKickExemptTeam !== undefined &&
    s.nextKickExemptTeam !== null &&
    ![0, 1].includes(s.nextKickExemptTeam)
  )
    throw Error("Invalid saved restart exemption");
  if (
    s.offsides !== undefined &&
    (!Array.isArray(s.offsides) ||
      s.offsides.length !== 2 ||
      s.offsides.some((n) => !Number.isInteger(n) || n < 0 || n > 10000))
  )
    throw Error("Invalid saved offside count");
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
  if (
    !match.selection ||
    match.phase === "abandoned" ||
    match.phase === "finished"
  )
    return null;
  return validateMatchSave({
    version: 1,
    cards: structuredClone(match.cards || []),
    controlled: match.controlled,
    offside: match.offside ?? null,
    indirect: match.indirect ? { ...match.indirect } : null,
    nextKickExemptTeam: match.nextKickExemptTeam ?? null,
    offsides: [...(match.offsides || [0, 0])],
    selection: match.selection,
    substitutions: structuredClone(match.substitutions || []),
    duration: match.duration,
    half: match.half,
    firstKickoff: match.firstKickoff,
    difficulty: match.difficulty,
    weather: match.weather || "summer",
    training: match.training,
    time: match.time,
    phase: match.phase,
    lastBoxChallengeAt: match.lastBoxChallengeAt ?? -1,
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
    ...(match.shootout ? { shootout: structuredClone(match.shootout) } : {}),
    savedAt: new Date().toISOString(),
  });
}
export function restoreMatch(match, snapshot) {
  const s = validateMatchSave(snapshot);
  match.weather = matchWeather(s.weather);
  if (s.shootout) match.shootout = structuredClone(s.shootout);
  match.indirect = s.indirect ? { ...s.indirect } : null;
  match.offside = structuredClone(s.offside ?? null);
  match.nextKickExemptTeam = s.nextKickExemptTeam ?? null;
  match.offsides = [...(s.offsides || [0, 0])];
  match.setHalf(s.half ?? 1);
  match.firstKickoff = s.firstKickoff ?? 0;
  match.time = s.time;
  match.phase = s.phase;
  match.lastBoxChallengeAt = s.lastBoxChallengeAt ?? -1;
  match.cards = structuredClone(s.cards || []);
  restoreSubstitutions(match, s.substitutions);
  match.score = [...s.score];
  match.wait = s.wait;
  match.kickoff = s.kickoff;
  match.restart = s.restart ? { ...s.restart } : null;
  match.ball = { ...s.ball };
  match.lastOwner = s.ball.owner;
  match.stats = { ...s.stats };
  for (const p of s.players) Object.assign(match.players[p.id], p);
  const out = validateCards(s);
  for (const p of match.players) p.sentOff = out.has(p.id);
  for (const team of [0, 1]) assignKeeper(match.players, team);
  match.controlled = s.controlled;
  return match;
}
