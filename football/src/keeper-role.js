// Fixed lineup order makes the emergency assignment reproducible after reload.
export function keeperSlot(lineup, team, out) {
  const start = team * 11;
  for (const role of ["GK", "DEF", "MID", "FWD"]) {
    const slot = lineup.findIndex(
      (player, i) => player.role === role && !out.has(start + i),
    );
    if (slot >= 0) return start + slot;
  }
  throw Error("No eligible goalkeeper");
}
export function assignKeeper(players, team) {
  const side = players.filter((p) => p.team === team);
  const out = new Set(side.filter((p) => p.sentOff).map((p) => p.id));
  const id = keeperSlot(side, team, out);
  for (const p of side) p.gk = p.id === id;
  return players[id];
}
