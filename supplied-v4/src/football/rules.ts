import {
  MatchEngine,
  teamPlayers,
  opponentPlayers,
  findPlayer,
} from "./engine";
import { PITCH, distance, isInsideGoal, kickBall } from "./physics";

export function updateRules(e: MatchEngine, dt: number) {
  const s = e.state;
  s.clock += dt;

  if (s.phase === "kickoff") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) {
      s.phase = "play";
      s.restartSpot = null;
    }
    return;
  }
  if (s.phase === "goal") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) resetKickoff(e);
    return;
  }
  if (s.phase === "halftime") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) {
      s.half = 2;
      s.clock = 0;
      resetKickoff(e);
    }
    return;
  }
  if (s.phase === "fulltime") return;
  if (s.phase === "throwin" || s.phase === "corner" || s.phase === "goalkick") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) {
      if (s.restartSpot && s.restartTeam) {
        e.ball.x = s.restartSpot.x;
        e.ball.y = s.restartSpot.y;
        e.ball.z = 0;
        e.ball.vx = 0;
        e.ball.vy = 0;
        e.ball.vz = 0;
        e.ball.ownerId = null;
        const team = teamPlayers(e, s.restartTeam).find(
          (p) => p.data.role !== "GK",
        );
        if (team) {
          e.state.controlledPlayerId = team.data.id;
        }
      }
      s.phase = "play";
      s.restartSpot = null;
    }
    return;
  }

  // Ball possession pickup
  if (!e.ball.ownerId) {
    for (const p of [...e.homePlayers, ...e.awayPlayers]) {
      if (p.sentOff || p.state === "kick" || p.state === "tackle") continue;
      if (distance(p, e.ball) < 2.2 && e.ball.z < 1.8) {
        e.ball.ownerId = p.data.id;
        e.ball.lastTouchId = p.data.id;
        e.ball.lastTouchTeam = p.teamId;
        s.possessionTeam = p.teamId;
        if (p.teamId === e.home.id) s.controlledPlayerId = p.data.id;
        break;
      }
    }
  } else {
    const carrier = findPlayer(e, e.ball.ownerId);
    if (carrier) {
      e.ball.x = carrier.x + Math.cos(carrier.facing) * 1.1;
      e.ball.y = carrier.y + Math.sin(carrier.facing) * 1.1;
      e.ball.z = 0;
      s.possessionTeam = carrier.teamId;
    }
  }

  // Goals
  if (isInsideGoal(e.ball.x, e.ball.y, "left")) {
    s.scoreAway++;
    s.phase = "goal";
    s.phaseTimer = 2.2;
    e.onEvent(
      "goal",
      `GOAL! ${e.away.name} score! ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`,
    );
    e.onCommentary(`GOAL! ${e.away.name} find the net!`);
    e.onTrophy("__goal");
    return;
  }
  if (isInsideGoal(e.ball.x, e.ball.y, "right")) {
    s.scoreHome++;
    s.phase = "goal";
    s.phaseTimer = 2.2;
    e.onEvent(
      "goal",
      `GOAL! ${e.home.name} score! ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`,
    );
    e.onCommentary(`GOAL! ${e.home.name} find the net!`);
    e.onTrophy("__goal");
    return;
  }

  // Out of bounds
  if (e.ball.y < 0 || e.ball.y > PITCH.H) {
    const team = e.ball.lastTouchTeam === e.home.id ? e.away.id : e.home.id;
    s.phase = "throwin";
    s.phaseTimer = 1.2;
    s.restartTeam = team;
    s.restartSpot = {
      x: Math.max(4, Math.min(PITCH.W - 4, e.ball.x)),
      y: e.ball.y < 0 ? 1 : PITCH.H - 1,
    };
    e.onCommentary(
      `Throw-in to ${team === e.home.id ? e.home.name : e.away.name}.`,
    );
    return;
  }
  if (e.ball.x < 0 || e.ball.x > PITCH.W) {
    const team = e.ball.lastTouchTeam === e.home.id ? e.away.id : e.home.id;
    if (e.ball.x < 0) {
      s.phase = "corner";
      s.phaseTimer = 1.4;
      s.restartTeam = e.away.id;
      s.restartSpot = { x: 2, y: e.ball.y < PITCH.H / 2 ? 2 : PITCH.H - 2 };
    } else {
      s.phase = "corner";
      s.phaseTimer = 1.4;
      s.restartTeam = e.home.id;
      s.restartSpot = {
        x: PITCH.W - 2,
        y: e.ball.y < PITCH.H / 2 ? 2 : PITCH.H - 2,
      };
    }
    e.onCommentary(
      `Corner to ${s.restartTeam === e.home.id ? e.home.name : e.away.name}.`,
    );
    return;
  }

  // Half time / full time
  if (s.half === 1 && s.clock >= 180) {
    s.phase = "halftime";
    s.phaseTimer = 2.5;
    e.onEvent(
      "halftime",
      `Half time: ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`,
    );
  } else if (s.half === 2 && s.clock >= 180) {
    s.phase = "fulltime";
    e.onEvent(
      "fulltime",
      `Full time: ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`,
    );
  }
}

export function resetKickoff(e: MatchEngine) {
  const s = e.state;
  e.ball.x = PITCH.W / 2;
  e.ball.y = PITCH.H / 2;
  e.ball.z = 0;
  e.ball.vx = 0;
  e.ball.vy = 0;
  e.ball.vz = 0;
  e.ball.ownerId = null;
  const homeForward =
    e.homePlayers.find((p) => p.data.role === "ST") || e.homePlayers[9];
  const awayForward =
    e.awayPlayers.find((p) => p.data.role === "ST") || e.awayPlayers[9];
  e.homePlayers.forEach((p) => {
    p.x = p.homeX;
    p.y = p.homeY;
    p.state = "idle";
    p.stateTimer = 0;
  });
  e.awayPlayers.forEach((p) => {
    p.x = p.homeX;
    p.y = p.homeY;
    p.state = "idle";
    p.stateTimer = 0;
  });
  if (homeForward) {
    homeForward.x = PITCH.W / 2 - 2;
    homeForward.y = PITCH.H / 2;
    e.state.controlledPlayerId = homeForward.data.id;
  }
  if (awayForward) {
    awayForward.x = PITCH.W / 2 + 2;
    awayForward.y = PITCH.H / 2;
  }
  s.phase = "kickoff";
  s.phaseTimer = 1.8;
  s.restartSpot = null;
  s.restartTeam = e.home.id;
}
