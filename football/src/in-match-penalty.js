import { keeperSlot } from "./keeper-role.js";
// IFAB Laws 12/14: fixed 105 m pitch, 11 m mark and 9.15 m exclusion.
const GOAL_X = 52.5,
  BOX_X = 36,
  BOX_Z = 20.16,
  MARK_X = 41.5;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function inDefendingPenaltyArea(point, attackingDirection) {
  const x = point.x * attackingDirection;
  return x >= BOX_X && x <= GOAL_X && Math.abs(point.z) <= BOX_Z;
}
export function awardInMatchPenalty(match, victim) {
  const direction = match.attackDirection(victim.team);
  const keeper = match.players.find((p) => p.team !== victim.team && p.gk);
  match.restart = {
    kind: "penalty",
    status: "setup",
    team: victim.team,
    direction,
    x: direction * MARK_X,
    z: 0,
    label: "PENALTY KICK",
    takerId: victim.id,
    keeperId: keeper.id,
    aimZ: 0,
    aimHeight: 0.7,
    elapsed: 0,
    extended: false,
    keeperTarget: 0,
  };
  match.phase = "restart";
  match.wait = 1.8;
  match.indirect = null;
  match.offside = null;
  match.nextKickExemptTeam = null;
  Object.assign(match.ball, { owner: null, vx: 0, vz: 0, vy: 0 });
}
function prepare(match) {
  const r = match.restart,
    taker = match.players[r.takerId],
    keeper = match.players[r.keeperId];
  let slot = 0;
  for (const p of match.players) {
    p.vx = p.vz = 0;
    if (p === taker || p === keeper) continue;
    if (p.gk) {
      p.x = -r.direction * 49;
      p.z = 0;
      continue;
    }
    const row = Math.floor(slot / 10),
      z = ((slot % 10) - 4.5) * 3.2;
    const behind = Math.max(
      8.5 + row * 2.2,
      Math.sqrt(Math.max(0, 9.15 ** 2 - z ** 2)) + 0.15,
    );
    p.x = r.x - r.direction * behind;
    p.z = z;
    slot++;
  }
  taker.x = r.x - r.direction * 0.8;
  taker.z = 0;
  taker.angle = (r.direction * Math.PI) / 2;
  keeper.x = r.direction * GOAL_X;
  keeper.z = 0;
  keeper.angle = (-r.direction * Math.PI) / 2;
  Object.assign(match.ball, {
    x: r.x,
    z: 0,
    y: 0.11,
    owner: taker.id,
    last: r.team,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
    curve: 0,
  });
  match.controlled = r.team === match.userTeam ? taker.id : keeper.id;
  match.lastOwner = taker.id;
  r.status = "aim";
  r.elapsed = 0;
  match.events.push({ type: "restart", label: "PENALTY KICK · READY" });
}
export function strikeInMatchPenalty(match, power) {
  const r = match.restart;
  if (r?.kind !== "penalty" || r.status !== "aim") return;
  const speed = 22 + clamp(power, 0, 1) * 16,
    flight = Math.hypot(11, r.aimZ) / speed;
  match.stats.shots++;
  match.kick(
    match.players[r.takerId],
    speed,
    { x: r.direction * GOAL_X, z: r.aimZ },
    (r.aimHeight - 0.11 + 4.905 * flight * flight) / flight,
  );
  r.status = "flight";
  r.elapsed = 0;
  // Commit independently of the user's chosen aim; results still use ball physics.
  r.keeperTarget =
    r.direction * Math.sin(r.takerId * 1.73 + match.time * 0.23) * 3.2;
  match.phase = "playing";
}
export function inMatchPenaltyAction(match, kind, power) {
  const r = match.restart;
  if (
    r?.kind === "penalty" &&
    r.status === "flight" &&
    r.team !== match.userTeam &&
    kind === "switch"
  )
    return true;
  if (match.phase !== "restart" || r?.kind !== "penalty") return false;
  if (r.status !== "aim" || r.team !== match.userTeam) return true;
  if (kind === "shoot") strikeInMatchPenalty(match, power);
  else if (kind === "aim-left") r.aimZ = -2.8 * r.direction;
  else if (kind === "aim-centre") r.aimZ = 0;
  else if (kind === "aim-right") r.aimZ = 2.8 * r.direction;
  else if (kind === "aim-high") r.aimHeight = 2.2;
  else if (kind === "aim-low") r.aimHeight = 0.5;
  return true;
}
export function tickPenaltyPreparation(match, dt, input) {
  const r = match.restart;
  if (match.phase !== "restart" || r?.kind !== "penalty") return false;
  if (r.status === "setup") {
    if (r.elapsed === 0)
      match.events.push({ type: "restart", label: "PENALTY KICK" });
    r.elapsed += dt;
    match.wait -= dt;
    if (match.wait <= 0) prepare(match);
    return true;
  }
  if (r.status !== "aim") return false;
  r.elapsed += dt;
  if (r.team === match.userTeam) {
    r.aimZ = clamp(r.aimZ + (input.x || 0) * r.direction * 3 * dt, -4.4, 4.4);
    r.aimHeight = clamp(r.aimHeight - (input.z || 0) * 2 * dt, 0.2, 3.4);
  } else {
    const keeper = match.players[r.keeperId];
    keeper.z = clamp(
      keeper.z + (input.x || 0) * r.direction * 7 * dt,
      -3.5,
      3.5,
    );
    if (r.elapsed >= 1.8) {
      r.aimZ = r.direction * Math.sin(r.takerId * 3.1 + match.time) * 3.4;
      r.aimHeight = 0.4 + (Math.cos(r.takerId * 0.7) + 1) * 0.9;
      strikeInMatchPenalty(match, 0.7);
    }
  }
  return true;
}
export function tickPenaltyKeeper(match, player, dt) {
  const r = match.restart;
  if (
    r?.kind !== "penalty" ||
    r.status !== "flight" ||
    player.id !== r.keeperId ||
    player.team === match.userTeam
  )
    return false;
  player.x = r.direction * (GOAL_X - 0.8);
  if (r.elapsed >= 0.12)
    player.z += clamp(r.keeperTarget - player.z, -6.5 * dt, 6.5 * dt);
  player.angle = (-r.direction * Math.PI) / 2;
  return true;
}
export function finishPenaltyFlight(match, dt) {
  const r = match.restart;
  if (r?.kind !== "penalty" || r.status !== "flight") return;
  r.elapsed += dt;
  const b = match.ball;
  if (
    match.phase !== "playing" ||
    b.owner !== null ||
    (Math.hypot(b.vx, b.vz) < 0.2 && b.y < 0.13)
  )
    r.status = "complete";
}
export function endPenaltyPeriod(match) {
  if (match.restart?.kind === "penalty") match.restart.status = "complete";
  match.time = match.half === 1 ? match.duration / 2 : match.duration;
  match.phase = match.half === 1 ? "halftime" : "finished";
  match.indirect = null;
  match.offside = null;
  match.ball.vx = match.ball.vy = match.ball.vz = 0;
  match.events.push({
    type: match.phase === "halftime" ? "halftime" : "fulltime",
    score: [...match.score],
  });
}
export function validateInMatchPenalty(restart, save, out = new Set()) {
  if (restart?.kind !== "penalty") return;
  const r = restart,
    finite = (n, a, b) =>
      typeof n === "number" && Number.isFinite(n) && n >= a && n <= b;
  const direction = (r.team === 0 ? 1 : -1) * ((save.half ?? 1) === 2 ? -1 : 1);
  if (
    !["setup", "aim", "flight", "complete"].includes(r.status) ||
    ![0, 1].includes(r.team) ||
    r.direction !== direction ||
    r.x !== direction * MARK_X ||
    r.z !== 0 ||
    !Number.isInteger(r.takerId) ||
    !Number.isInteger(r.keeperId) ||
    r.takerId < 0 ||
    r.takerId > 21 ||
    r.keeperId < 0 ||
    r.keeperId > 21 ||
    Math.floor(r.takerId / 11) !== r.team ||
    Math.floor(r.keeperId / 11) === r.team ||
    !finite(r.aimZ, -4.4, 4.4) ||
    !finite(r.aimHeight, 0.2, 3.4) ||
    !finite(r.elapsed, 0, 604800) ||
    !finite(r.keeperTarget, -3.2, 3.2) ||
    typeof r.extended !== "boolean"
  )
    throw Error("Invalid saved in-match penalty");
  const defending = r.team === 0 ? save.selection.away : save.selection.home;
  if (
    r.extended &&
    (save.training ||
      save.time !==
        ((save.half ?? 1) === 1 ? save.duration / 2 : save.duration) ||
      ["setup", "aim"].includes(r.status))
  )
    throw Error("Invalid saved penalty period extension");
  if (r.status === "aim") {
    const b = save.ball,
      keeper = save.players[r.keeperId],
      taker = save.players[r.takerId];
    if (
      b.x !== r.x ||
      b.z !== 0 ||
      b.y !== 0.11 ||
      b.vx !== 0 ||
      b.vy !== 0 ||
      b.vz !== 0 ||
      keeper.x !== r.direction * GOAL_X ||
      Math.abs(keeper.z) > 3.5 ||
      Math.abs(taker.x - (r.x - r.direction * 0.8)) > 1e-6 ||
      taker.z !== 0
    )
      throw Error("Invalid saved penalty setup");
    for (const p of save.players.filter(
      (p) => ![r.takerId, r.keeperId].includes(p.id),
    )) {
      if (
        r.direction * (p.x - r.x) >= 0 ||
        Math.hypot(p.x - r.x, p.z) < 9.149 ||
        inDefendingPenaltyArea(p, r.direction)
      )
        throw Error("Invalid saved penalty exclusion area");
    }
  }
  if (
    keeperSlot(defending.lineup, 1 - r.team, out) !== r.keeperId ||
    (["setup", "aim"].includes(r.status) && save.phase !== "restart") ||
    (r.status === "setup" && save.ball.owner !== null) ||
    (r.status === "aim" && save.ball.owner !== r.takerId) ||
    (r.status === "flight" &&
      (save.phase !== "playing" || save.ball.owner !== null))
  )
    throw Error("Inconsistent saved in-match penalty");
}
