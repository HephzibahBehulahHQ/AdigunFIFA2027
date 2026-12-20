// The engine's outfield sliding foul from behind is treated as reckless.
export function book(match, player) {
  if (player.gk || player.sentOff || match.training) return null;
  const second = match.cards.some(
    (c) => c.id === player.id && c.externalId === player.externalId,
  );
  const card = {
    id: player.id,
    externalId: player.externalId,
    name: player.name,
    time: match.time,
    second,
  };
  match.cards.push(card);
  if (second) {
    player.sentOff = true;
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
  const booked = new Set(),
    out = new Set();
  let time = 0;
  for (const c of cards) {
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
      player.role === "GK" ||
      player.id !== c.externalId ||
      player.name !== c.name ||
      !Number.isFinite(c.time) ||
      c.time < time ||
      c.time > save.time ||
      out.has(c.id) ||
      booked.has(c.externalId) !== c.second ||
      save.training ||
      save.shootout
    )
      throw Error("Invalid card history");
    time = c.time;
    booked.add(c.externalId);
    if (c.second) {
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
