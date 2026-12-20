// Recorded simulation seconds are independent of display refresh rate.
export const replayRate = 0.5;
export function sampleReplay(frames, elapsed) {
  const first = frames[0],
    last = frames.at(-1);
  if (!first) return null;
  const t = first.recorded + elapsed;
  if (t >= last.recorded) return last;
  if (t <= first.recorded) return first;
  const i = frames.findIndex((f) => f.recorded > t);
  const a = frames[i - 1],
    b = frames[i],
    u = (t - a.recorded) / (b.recorded - a.recorded);
  const mix = (x, y) => x + (y - x) * u;
  function position(p, q) {
    // A restart or substitution is a cut, not movement across the pitch.
    if (Math.hypot(q.x - p.x, q.z - p.z) > 3 || p.externalId !== q.externalId)
      return p;
    const next = { ...p, x: mix(p.x, q.x), z: mix(p.z, q.z) };
    if (p.angle === undefined) return { ...next, y: mix(p.y, q.y) };
    const turn = q.angle - p.angle;
    next.angle = p.angle + u * Math.atan2(Math.sin(turn), Math.cos(turn));
    return next;
  }
  return {
    ...a,
    time: mix(a.time, b.time),
    ball: position(a.ball, b.ball),
    players: a.players.map((p, j) => position(p, b.players[j])),
  };
}
export function recordFrame(match, dt) {
  const b = match.ball;
  match.frames.push({
    recorded: (match.frames.at(-1)?.recorded ?? 0) + dt,
    controlled: match.controlled,
    score: [...match.score],
    time: match.time,
    ball: { x: b.x, y: b.y, z: b.z, vx: b.vx, vz: b.vz },
    players: match.players.map((p) => ({
      x: p.x,
      z: p.z,
      id: p.id,
      sentOff: !!p.sentOff,
      stamina: p.stamina,
      angle: p.angle,
      externalId: p.externalId,
      name: p.name,
      number: p.number,
      team: p.team,
      gk: p.gk,
    })),
  });
  if (match.frames.length > 360) match.frames.shift();
}
