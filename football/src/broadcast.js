// Keep the ball in frame at either touchline. Widen during long passes.
export function broadcastView(ball, portrait) {
  const flight = Math.min(1, Math.hypot(ball.vx ?? 0, ball.vz ?? 0) / 24);
  const x = ball.x * 0.9,
    z = ball.z * 0.9;
  if (portrait)
    return { target: [x, 0, z], eye: [x, 62 + flight * 14, z + 0.01] };
  const height = 14 + flight * 5 + Math.max(0, z - 14) * 0.26;
  return {
    target: [x, Math.min(3, ball.y * 0.5), z],
    eye: [x * 0.93, height, Math.min(36, z + 24 + flight * 6)],
  };
}
