export function shootoutResult(attempts) {
  const taken = [0, 0],
    score = [0, 0];
  let winner = null;
  for (const a of attempts) {
    if (
      winner !== null ||
      a.team !== taken.reduce((n, v) => n + v, 0) % 2 ||
      typeof a.goal !== "boolean"
    )
      throw Error("Invalid shootout attempt order");
    taken[a.team]++;
    score[a.team] += Number(a.goal);
    if (taken[0] <= 5 && taken[1] <= 5) {
      if (score[0] > score[1] + 5 - taken[1]) winner = 0;
      if (score[1] > score[0] + 5 - taken[0]) winner = 1;
    }
    if (taken[0] >= 5 && taken[0] === taken[1] && score[0] !== score[1])
      winner = score[0] > score[1] ? 0 : 1;
  }
  return { taken, score, winner };
}
export function validatePenaltySnapshot(s, score) {
  if (
    !s ||
    !Array.isArray(s.attempts) ||
    s.attempts.length > 200 ||
    !["aim", "flight", "result"].includes(s.status) ||
    !Number.isFinite(s.elapsed) ||
    s.elapsed < 0 ||
    s.elapsed > 100 ||
    !Number.isFinite(s.aimZ) ||
    Math.abs(s.aimZ) > 4.5 ||
    !Number.isFinite(s.aimHeight) ||
    s.aimHeight < 0.15 ||
    s.aimHeight > 3.5 ||
    !Number.isFinite(s.keeperTarget) ||
    Math.abs(s.keeperTarget) > 3.5 ||
    !Number.isInteger(s.taker) ||
    s.taker < 0 ||
    s.taker > 21 ||
    !Number.isInteger(s.keeper) ||
    s.keeper < 0 ||
    s.keeper > 21 ||
    ![0, 1].includes(s.turn)
  )
    throw Error("Invalid saved shootout state");
  const result = shootoutResult(s.attempts);
  if (
    result.winner !== null ||
    result.score.some((n, i) => n !== score[i]) ||
    (s.status !== "result" && s.turn !== s.attempts.length % 2) ||
    (s.status === "result" && s.turn !== (s.attempts.length - 1) % 2)
  )
    throw Error("Saved shootout score disagrees with its kicks");
  return s;
}
