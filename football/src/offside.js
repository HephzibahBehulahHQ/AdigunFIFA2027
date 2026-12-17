// Position is judged at a teammate's touch; being in that position alone is not an offence.
export function offsideAtKick(
  players,
  team,
  ball,
  kickerId,
  exempt = false,
  direction = team === 0 ? 1 : -1,
) {
  if (exempt) return null;
  if (![1, -1].includes(direction)) throw Error("Invalid attacking direction");
  const opponents = players
    .filter((p) => p.team !== team)
    .map((p) => p.x * direction)
    .sort((a, b) => b - a);
  const line = opponents[1] ?? -Infinity,
    ballLine = ball.x * direction;
  const candidates = players
    .filter(
      (p) =>
        p.team === team &&
        p.id !== kickerId &&
        p.x * direction > 0 &&
        p.x * direction > ballLine + 1e-6 &&
        p.x * direction > line + 1e-6,
    )
    .map((p) => p.id);
  return candidates.length ? { team, kickerId, candidates } : null;
}
export function validateOffsideState(state) {
  if (state === null || state === undefined) return null;
  if (
    ![0, 1].includes(state.team) ||
    !Number.isInteger(state.kickerId) ||
    state.kickerId < 0 ||
    state.kickerId > 21 ||
    Math.floor(state.kickerId / 11) !== state.team ||
    !Array.isArray(state.candidates) ||
    state.candidates.length > 10 ||
    new Set(state.candidates).size !== state.candidates.length ||
    state.candidates.some(
      (id) =>
        !Number.isInteger(id) ||
        id < 0 ||
        id > 21 ||
        id === state.kickerId ||
        Math.floor(id / 11) !== state.team,
    )
  )
    throw Error("Invalid saved offside judgement");
  return state;
}
export function offsideOnTouch(state, player) {
  if (
    !state ||
    player.team !== state.team ||
    !state.candidates.includes(player.id)
  )
    return false;
  return true;
}
