import { BallState, PlayerRuntime } from "./types";

export const PITCH = {
  W: 105,
  H: 68,
  GOAL_W: 7.32,
  GOAL_D: 2.0,
  PENALTY_W: 40.32,
  PENALTY_D: 16.5,
  SIX_W: 18.32,
  SIX_D: 5.5,
  CIRCLE_R: 9.15,
};

export function createBall(): BallState {
  return {
    x: PITCH.W / 2,
    y: PITCH.H / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    ownerId: null,
    lastTouchId: null,
    lastTouchTeam: null,
  };
}

export function updateBall(b: BallState, dt: number) {
  if (b.ownerId) {
    b.z = 0;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    return;
  }
  b.vz -= 9.81 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (b.z <= 0) {
    b.z = 0;
    if (Math.abs(b.vz) > 1.2) b.vz = -b.vz * 0.48;
    else b.vz = 0;
    b.vx *= 0.985;
    b.vy *= 0.985;
  } else {
    b.vx *= 0.998;
    b.vy *= 0.998;
  }
  if (Math.abs(b.vx) < 0.02) b.vx = 0;
  if (Math.abs(b.vy) < 0.02) b.vy = 0;
}

export function kickBall(
  b: BallState,
  dirX: number,
  dirY: number,
  power: number,
  loft: number,
  playerId: string,
  teamId: string,
) {
  const len = Math.hypot(dirX, dirY) || 1;
  b.vx = (dirX / len) * power;
  b.vy = (dirY / len) * power;
  b.vz = loft;
  b.ownerId = null;
  b.lastTouchId = playerId;
  b.lastTouchTeam = teamId;
  b.spin = (Math.random() - 0.5) * 6;
}

export function distance(
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function clampPlayerToPitch(p: PlayerRuntime) {
  p.x = Math.max(1.5, Math.min(PITCH.W - 1.5, p.x));
  p.y = Math.max(1.5, Math.min(PITCH.H - 1.5, p.y));
}

export function isInsideGoal(x: number, y: number, side: "left" | "right") {
  const half = PITCH.GOAL_W / 2;
  const cy = PITCH.H / 2;
  if (y < cy - half || y > cy + half) return false;
  if (side === "left") return x < 0;
  return x > PITCH.W;
}
