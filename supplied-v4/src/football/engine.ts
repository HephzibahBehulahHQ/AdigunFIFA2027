import {
  BallState,
  PlayerRuntime,
  MatchState,
  Team,
  RosterPlayer,
} from "./types";
import {
  PITCH,
  createBall,
  updateBall,
  kickBall,
  distance,
  angleTo,
  clampPlayerToPitch,
  isInsideGoal,
} from "./physics";
import { formationFor, slotForRoster } from "./teams";

export const PLAYER_SPEED = 7.2;
export const SPRINT_MULT = 1.38;
export const BALL_CONTROL_RADIUS = 2.1;
export const TACKLE_RADIUS = 2.8;
export const MATCH_HALF = 180;

export interface MatchEngine {
  home: Team;
  away: Team;
  homePlayers: PlayerRuntime[];
  awayPlayers: PlayerRuntime[];
  ball: BallState;
  state: MatchState;
  input: {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    sprint: boolean;
    pass: boolean;
    shoot: boolean;
    shootHeld: number;
    switchPlayer: boolean;
    tackle: boolean;
    lob: boolean;
  };
  onCommentary: (text: string) => void;
  onEvent: (type: string, text: string) => void;
  onTrophy: (trophyId: string) => void;
}

function makeRuntime(
  team: Team,
  p: RosterPlayer,
  index: number,
  isHome: boolean,
): PlayerRuntime {
  const form = formationFor(team.formation);
  const slots = slotForRoster(team.formation);
  const slotKey = slots[index];
  let anchorKey = slotKey;
  if (slotKey === "CB" && index === 2) anchorKey = "CB1";
  if (slotKey === "CB" && index === 3) anchorKey = "CB2";
  if (slotKey === "CM" && index === 6) anchorKey = "CM1";
  if (slotKey === "CM" && index === 7) anchorKey = "CM2";
  if (slotKey === "CDM" && index === 5) anchorKey = "CDM";
  if (slotKey === "ST" && index === 10) anchorKey = "ST";
  const [fx, fy] = form[anchorKey] || [0.5, 0.5];
  const x = isHome ? fx * PITCH.W : (1 - fx) * PITCH.W;
  const y = fy * PITCH.H;
  return {
    data: p,
    teamId: team.id,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: isHome ? 0 : Math.PI,
    stamina: 100,
    state: "idle",
    stateTimer: 0,
    animFrame: 0,
    animTimer: 0,
    homeX: x,
    homeY: y,
    yellowCards: 0,
    sentOff: false,
  };
}

export function createEngine(
  home: Team,
  away: Team,
  onCommentary: (t: string) => void,
  onEvent: (t: string, txt: string) => void,
  onTrophy: (id: string) => void,
): MatchEngine {
  const homePlayers = home.roster.map((p, i) => makeRuntime(home, p, i, true));
  const awayPlayers = away.roster.map((p, i) => makeRuntime(away, p, i, false));
  const ball = createBall();
  const state: MatchState = {
    half: 1,
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    homeTeamId: home.id,
    awayTeamId: away.id,
    possessionTeam: home.id,
    controlledPlayerId: homePlayers[9].data.id,
    phase: "kickoff",
    phaseTimer: 1.8,
    restartSpot: null,
    restartTeam: null,
    commentary: [],
    events: [],
  };
  return {
    home,
    away,
    homePlayers,
    awayPlayers,
    ball,
    state,
    input: {
      up: false,
      down: false,
      left: false,
      right: false,
      sprint: false,
      pass: false,
      shoot: false,
      shootHeld: 0,
      switchPlayer: false,
      tackle: false,
      lob: false,
    },
    onCommentary,
    onEvent,
    onTrophy,
  };
}

export function allPlayers(e: MatchEngine) {
  return [...e.homePlayers, ...e.awayPlayers];
}
export function findPlayer(e: MatchEngine, id: string | null) {
  return id ? allPlayers(e).find((p) => p.data.id === id) || null : null;
}
export function teamPlayers(e: MatchEngine, teamId: string) {
  return teamId === e.home.id ? e.homePlayers : e.awayPlayers;
}
export function opponentPlayers(e: MatchEngine, teamId: string) {
  return teamId === e.home.id ? e.awayPlayers : e.homePlayers;
}
export function controlled(e: MatchEngine) {
  return findPlayer(e, e.state.controlledPlayerId);
}

export function autoSwitchControl(e: MatchEngine) {
  const cur = controlled(e);
  const team = e.state.possessionTeam || e.home.id;
  const mates = teamPlayers(e, team).filter(
    (p) => p.data.role !== "GK" && !p.sentOff,
  );
  if (!mates.length) return;
  const nearest = mates.reduce(
    (best, p) => (distance(p, e.ball) < distance(best, e.ball) ? p : best),
    mates[0],
  );
  if (!cur || distance(cur, e.ball) > 18)
    e.state.controlledPlayerId = nearest.data.id;
}

export function passToNearestTeammate(e: MatchEngine, lofted: boolean) {
  const c = controlled(e);
  if (!c) return;
  const mates = teamPlayers(e, c.teamId).filter(
    (p) => p.data.id !== c.data.id && p.data.role !== "GK" && !p.sentOff,
  );
  const forward = c.teamId === e.home.id ? 1 : -1;
  const target = mates
    .map((p) => ({
      p,
      score:
        -distance(c, p) * 0.3 +
        (p.x - c.x) * forward * 0.9 -
        Math.abs(p.y - c.y) * 0.2,
    }))
    .sort((a, b) => b.score - a.score)[0]?.p;
  if (!target) return;
  const ang = angleTo(c, target);
  const power = lofted ? 22 : Math.min(28, 14 + distance(c, target) * 0.55);
  kickBall(
    e.ball,
    Math.cos(ang),
    Math.sin(ang),
    power,
    lofted ? 9 : 0.6,
    c.data.id,
    c.teamId,
  );
  c.state = "kick";
  c.stateTimer = 0.18;
  e.onCommentary(
    `${c.data.name} plays a ${lofted ? "lofted" : "ground"} pass toward ${target.data.name}.`,
  );
}

export function shootAtGoal(e: MatchEngine, power: number) {
  const c = controlled(e);
  if (!c) return;
  const goalX = c.teamId === e.home.id ? PITCH.W : 0;
  const goalY = PITCH.H / 2 + (Math.random() - 0.5) * (PITCH.GOAL_W * 0.7);
  const ang = angleTo(c, { x: goalX, y: goalY });
  const p = Math.min(42, 18 + power * 26);
  kickBall(
    e.ball,
    Math.cos(ang),
    Math.sin(ang),
    p,
    2.2 + power * 2.4,
    c.data.id,
    c.teamId,
  );
  c.state = "kick";
  c.stateTimer = 0.22;
  e.onCommentary(`${c.data.name} shoots!`);
  if (power > 0.75) e.onTrophy("__longshot");
}

export function tryTackle(e: MatchEngine) {
  const c = controlled(e);
  if (!c || c.state === "tackle") return;
  c.state = "tackle";
  c.stateTimer = 0.4;
  const opp = opponentPlayers(e, c.teamId);
  const carrier = opp.find((p) => p.data.id === e.ball.ownerId);
  if (carrier && distance(c, carrier) < TACKLE_RADIUS) {
    const success =
      Math.random() <
      0.62 + (c.data.attrs.defending - carrier.data.attrs.dribbling) * 0.004;
    if (success) {
      e.ball.ownerId = null;
      kickBall(
        e.ball,
        Math.cos(c.facing),
        Math.sin(c.facing),
        8,
        0.5,
        c.data.id,
        c.teamId,
      );
      e.onCommentary(`${c.data.name} wins the ball with a clean tackle!`);
      e.onTrophy("__tackle");
    } else if (Math.random() < 0.18) {
      c.yellowCards++;
      e.onEvent("card", `Yellow card for ${c.data.name}`);
      if (c.yellowCards >= 2) {
        c.sentOff = true;
        e.onEvent("red", `${c.data.name} is sent off!`);
      }
    }
  }
}

export function updateControlledInput(e: MatchEngine, dt: number) {
  const c = controlled(e);
  if (!c) return;
  const inp = e.input;
  const sprint = inp.sprint && c.stamina > 8;
  const speed =
    PLAYER_SPEED *
    (sprint ? SPRINT_MULT : 1) *
    (0.85 + (c.data.attrs.pace - 70) * 0.005);
  let dx = 0,
    dy = 0;
  if (inp.up) dy -= 1;
  if (inp.down) dy += 1;
  if (inp.left) dx -= 1;
  if (inp.right) dx += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
    c.vx = dx * speed;
    c.vy = dy * speed;
    c.facing = Math.atan2(dy, dx);
    c.state = sprint ? "sprint" : "run";
    c.stamina = Math.max(0, c.stamina - (sprint ? 6 : 2.5) * dt);
  } else {
    c.vx *= 0.7;
    c.vy *= 0.7;
    if (c.state === "run" || c.state === "sprint") c.state = "idle";
    c.stamina = Math.min(100, c.stamina + 4 * dt);
  }
  if (inp.shoot) e.input.shootHeld = Math.min(1, e.input.shootHeld + dt * 1.6);
  else if (e.input.shootHeld > 0.05) {
    shootAtGoal(e, e.input.shootHeld);
    e.input.shootHeld = 0;
  }
}
