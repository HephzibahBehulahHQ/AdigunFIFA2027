import {
  MatchEngine,
  controlled,
  findPlayer,
  teamPlayers,
  opponentPlayers,
} from "./engine";
import { PITCH, distance, angleTo, kickBall } from "./physics";
import { PlayerRuntime } from "./types";

export function nearestDefenderToBall(e: MatchEngine, teamId: string) {
  const opp = opponentPlayers(e, teamId);
  const field = opp.filter((p) => p.data.role !== "GK" && !p.sentOff);
  if (!field.length) return "";
  return field.reduce(
    (best, p) => (distance(p, e.ball) < distance(best, e.ball) ? p : best),
    field[0],
  ).data.id;
}

export function updateAI(e: MatchEngine, dt: number) {
  const players = [...e.homePlayers, ...e.awayPlayers];
  const ball = e.ball;

  for (const p of players) {
    if (p.sentOff) continue;
    if (p.data.id === e.state.controlledPlayerId) continue;

    if (p.stateTimer > 0) {
      p.stateTimer -= dt;
      if (p.stateTimer <= 0 && p.state !== "idle") p.state = "idle";
      continue;
    }

    const isHome = p.teamId === e.home.id;
    const mates = teamPlayers(e, p.teamId);
    const opp = opponentPlayers(e, p.teamId);
    const teamHasBall =
      ball.ownerId && mates.some((m) => m.data.id === ball.ownerId);
    const oppHasBall =
      ball.ownerId && opp.some((m) => m.data.id === ball.ownerId);
    const shiftX = (ball.x / PITCH.W - 0.5) * 18 * (isHome ? 1 : -1);
    const shiftY = (ball.y / PITCH.H - 0.5) * 12;
    let tx = p.homeX + shiftX * 0.5;
    let ty = p.homeY + shiftY * 0.4;

    if (p.data.role === "GK") {
      const goalX = isHome ? 4 : PITCH.W - 4;
      tx = goalX;
      ty = PITCH.H / 2 + (ball.y - PITCH.H / 2) * 0.25;
      if (distance(p, ball) < 9 && !ball.ownerId) {
        tx = ball.x;
        ty = ball.y;
      }
    } else if (teamHasBall) {
      if (["ST", "LW", "RW", "CAM"].includes(p.data.role)) {
        tx += (isHome ? 6 : -6) * (p.data.attrs.pace / 90);
        ty += Math.sin(performance.now() * 0.001 + p.data.number) * 6;
      }
    } else if (oppHasBall) {
      if (p.data.id === nearestDefenderToBall(e, p.teamId)) {
        tx = ball.x;
        ty = ball.y;
      } else if (distance(p, ball) < 14) {
        tx = ball.x + (isHome ? -1 : 1) * 1.5;
        ty = ball.y;
      }
    }

    const ang = angleTo(p, { x: tx, y: ty });
    const dist = distance(p, { x: tx, y: ty });
    const speed = 7.2 * 0.82 * (0.85 + (p.data.attrs.pace - 70) * 0.004);
    if (dist > 0.8) {
      p.vx = Math.cos(ang) * Math.min(speed, dist * 3);
      p.vy = Math.sin(ang) * Math.min(speed, dist * 3);
      p.facing = ang;
      p.state = "run";
    } else {
      p.vx *= 0.6;
      p.vy *= 0.6;
      if (p.state === "run") p.state = "idle";
    }

    // GK save
    if (
      p.data.role === "GK" &&
      !ball.ownerId &&
      ball.z < 2.5 &&
      distance(p, ball) < 2.6
    ) {
      const goalSide = isHome ? PITCH.W : 0;
      const ang2 = angleTo(p, {
        x: isHome ? PITCH.W - 10 : 10,
        y: PITCH.H / 2 + (Math.random() - 0.5) * 30,
      });
      kickBall(
        ball,
        Math.cos(ang2),
        Math.sin(ang2),
        20,
        6,
        p.data.id,
        p.teamId,
      );
      p.state = "dive";
      p.stateTimer = 0.5;
      e.onCommentary(`Great save by ${p.data.name}!`);
      e.onTrophy("__save");
    }

    // AI carrier decision
    if (ball.ownerId === p.data.id) {
      const goalX = isHome ? PITCH.W : 0;
      const distToGoal = Math.abs(goalX - p.x);
      const underPressure = opp.some((o) => distance(o, p) < 2.4);
      if (distToGoal < 26 && Math.random() < 0.06) {
        const goalY =
          PITCH.H / 2 + (Math.random() - 0.5) * (PITCH.GOAL_W * 0.6);
        const ang2 = angleTo(p, { x: goalX, y: goalY });
        kickBall(
          ball,
          Math.cos(ang2),
          Math.sin(ang2),
          34,
          2.4,
          p.data.id,
          p.teamId,
        );
        p.state = "kick";
        p.stateTimer = 0.2;
        e.onCommentary(`${p.data.name} shoots for goal!`);
      } else if (underPressure && Math.random() < 0.12) {
        const mates2 = mates.filter(
          (m) => m.data.id !== p.data.id && !m.sentOff && m.data.role !== "GK",
        );
        const target = mates2.reduce(
          (best, m) =>
            (isHome ? m.x - p.x : p.x - m.x) - distance(p, m) * 0.4 >
            (isHome ? best.x - p.x : p.x - best.x) - distance(p, best) * 0.4
              ? m
              : best,
          mates2[0],
        );
        if (target) {
          const ang2 = angleTo(p, target);
          kickBall(
            ball,
            Math.cos(ang2),
            Math.sin(ang2),
            22,
            0.8,
            p.data.id,
            p.teamId,
          );
          p.state = "kick";
          p.stateTimer = 0.18;
          e.onCommentary(`${p.data.name} passes to ${target.data.name}.`);
        }
      }
    }
  }
}
