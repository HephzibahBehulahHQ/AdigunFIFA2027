export type Role =
  | "GK"
  | "RB"
  | "CB"
  | "LB"
  | "CDM"
  | "CM"
  | "CAM"
  | "RW"
  | "ST"
  | "LW";

export interface PlayerAttributes {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  stamina: number;
}

export interface RosterPlayer {
  id: string;
  name: string;
  number: number;
  role: Role;
  nationality: string;
  skin: string;
  hair: string;
  boots: string;
  attrs: PlayerAttributes;
}

export interface TeamKit {
  primary: string;
  secondary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
}

export interface Team {
  id: string;
  name: string;
  short: string;
  country: string;
  leagueId?: string;
  city: string;
  badgeColors: [string, string];
  formation: "4-3-3" | "4-2-3-1" | "3-5-2" | "4-4-2";
  kit: TeamKit;
  roster: RosterPlayer[];
  rating: number;
}

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  ownerId: string | null;
  lastTouchId: string | null;
  lastTouchTeam: string | null;
}

export interface PlayerRuntime {
  data: RosterPlayer;
  teamId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  stamina: number;
  state:
    | "idle"
    | "run"
    | "sprint"
    | "kick"
    | "tackle"
    | "slide"
    | "dive"
    | "stunned"
    | "celebrate";
  stateTimer: number;
  animFrame: number;
  animTimer: number;
  homeX: number;
  homeY: number;
  yellowCards: number;
  sentOff: boolean;
}

export interface MatchState {
  half: 1 | 2;
  clock: number;
  scoreHome: number;
  scoreAway: number;
  homeTeamId: string;
  awayTeamId: string;
  possessionTeam: string | null;
  controlledPlayerId: string | null;
  phase:
    | "kickoff"
    | "play"
    | "goal"
    | "throwin"
    | "corner"
    | "goalkick"
    | "halftime"
    | "fulltime"
    | "foul";
  phaseTimer: number;
  restartSpot: { x: number; y: number } | null;
  restartTeam: string | null;
  commentary: { t: number; text: string }[];
  events: { t: number; type: string; text: string }[];
}

export interface Competition {
  id: string;
  name: string;
  type: "league" | "cup" | "worldcup";
  region: string;
  teamIds: string[];
  logo: string;
}
