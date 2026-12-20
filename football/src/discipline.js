import { assignKeeper } from "./keeper-role.js";
import { inDefendingPenaltyArea } from "./in-match-penalty.js";

// Conservative gameplay interpretation of Law 12 for a slide challenging
// for the ball. A penalty-area challenge retains the caution.
function deniesClearChance(match, offender, runner) {
  const direction = match.attackDirection(runner.team);
  if (
    inDefendingPenaltyArea(runner, direction) ||
    match.ball.owner !== runner.id
  )
    return false;
  const dx = 52.5 * direction - runner.x,
    dz = -runner.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 30 || distance === 0 || Math.abs(runner.z) > 16) return false;
  const forward = Math.sin(runner.angle) * dx + Math.cos(runner.angle) * dz;
  if (forward < 0.8 * distance) return false;
  if ((runner.x - offender.x) * dx + (runner.z - offender.z) * dz <= 0)
    return false;
  // Count defenders able to cover the line of approach, including a keeper.
  let cover = 0;
  for (const p of match.players) {
    if (p.team === runner.team || p === offender || p.sentOff) continue;
    const x = p.x - runner.x,
      z = p.z - runner.z;
    const along = (x * dx + z * dz) / distance;
    const across = Math.abs(x * dz - z * dx) / distance;
    if (
      along >= -1 &&
      along <= distance + 1 &&
      across <= 4 + Math.max(0, along) * 0.45
    )
      cover++;
  }
  return cover < 2;
}
// The engine's sliding foul from behind is treated as reckless.
function priorBookings(selection) {
  const ucl = selection?.ucl;
  return ucl?.stage === "extra-time" && Array.isArray(ucl.regulationBookings)
    ? ucl.regulationBookings
    : [];
}
export function book(match, player, runner) {
  if (player.sentOff || match.training) return null;
  const straight = deniesClearChance(match, player, runner);
  const second =
    !straight &&
    (priorBookings(match.selection).includes(player.externalId) ||
      match.cards.some(
        (c) => c.id === player.id && c.externalId === player.externalId,
      ));
  const card = {
    id: player.id,
    externalId: player.externalId,
    name: player.name,
    time: match.time,
    second,
    ...(straight ? { reason: "denied-clear-chance" } : {}),
  };
  match.cards.push(card);
  if (second || straight) {
    player.sentOff = true;
    if (player.gk) {
      const replacement = assignKeeper(match.players, player.team);
      replacement.x = -match.attackDirection(player.team) * 49;
      replacement.z = 0;
      card.replacement = replacement.name;
    }
    const teammates = match.players.filter(
      (p) => p.team === player.team && !p.sentOff,
    );
    if (match.controlled === player.id)
      match.controlled = teammates.find((p) => !p.gk).id;
    if (teammates.length < 7) {
      match.phase = "abandoned";
      match.restart = null;
    }
  }
  return card;
}
export function validateCards(save) {
  const cards = save.cards === undefined ? [] : save.cards;
  if (!Array.isArray(cards) || cards.length > 64)
    throw Error("Invalid card history");
  const booked = new Set(priorBookings(save.selection)),
    out = new Set();
  let time = 0;
  for (const c of cards) {
    const straight = c.reason === "denied-clear-chance";
    const team = Math.floor(c.id / 11),
      slot = c.id % 11;
    const source = [save.selection.home, save.selection.away][team];
    let player = source?.lineup[slot];
    for (const sub of save.substitutions || []) {
      if (sub.team !== team || sub.time > c.time) continue;
      const change = sub.changes.find((x) => x.slot === slot);
      if (change && !(sub.time === c.time && player?.id === c.externalId))
        player = source.bench.find((p) => p.id === change.inId);
    }
    if (
      !Number.isInteger(c.id) ||
      !player ||
      player.id !== c.externalId ||
      player.name !== c.name ||
      !Number.isFinite(c.time) ||
      c.time < time ||
      c.time > save.time ||
      out.has(c.id) ||
      (c.reason !== undefined && !straight) ||
      (!straight && booked.has(c.externalId)) !== c.second ||
      save.training ||
      save.shootout
    )
      throw Error("Invalid card history");
    time = c.time;
    booked.add(c.externalId);
    if (c.second || straight) {
      if (
        (save.substitutions || []).some(
          (s) =>
            s.team === team &&
            s.time >= time &&
            s.changes.some((x) => x.outId === c.externalId),
        )
      )
        throw Error("Dismissed player substituted");
      out.add(c.id);
    }
  }
  if (
    [
      save.controlled,
      save.ball?.owner,
      save.restart?.takerId,
      save.restart?.keeperId,
    ].some((id) => out.has(id)) ||
    [0, 1].some(
      (team) =>
        [...out].filter((id) => Math.floor(id / 11) === team).length > 4,
    )
  )
    throw Error("Invalid dismissed player");
  return out;
}
