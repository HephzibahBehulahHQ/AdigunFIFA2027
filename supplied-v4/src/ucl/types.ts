export type UCLPhase =
  | "league"
  | "playoff"
  | "r16"
  | "qf"
  | "sf"
  | "final"
  | "complete";

export interface UCLTeam {
  id: string;
  name: string;
  short: string;
  country: string;
  coefficient: number;
  pot: 1 | 2 | 3 | 4;
  badgeColors: [string, string];
  formation: "4-3-3" | "4-2-3-1" | "3-5-2" | "4-4-2";
  rating: number;
}

export interface UCLFixture {
  id: string;
  matchday: number;
  homeId: string;
  awayId: string;
  homeGoals: number | null;
  awayGoals: number | null;
  played: boolean;
  isUserMatch: boolean;
}

export interface UCLTableRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  awayGoals: number;
  awayWins: number;
}

export interface KnockoutTie {
  id: string;
  round: "playoff" | "r16" | "qf" | "sf" | "final";
  homeId: string;
  awayId: string;
  leg1HomeGoals: number | null;
  leg1AwayGoals: number | null;
  leg2HomeGoals: number | null;
  leg2AwayGoals: number | null;
  extraTime: boolean;
  penalties: { home: number; away: number } | null;
  winnerId: string | null;
  played: boolean;
}

export interface UCLState {
  phase: UCLPhase;
  season: string;
  userTeamId: string;
  pots: Record<1 | 2 | 3 | 4, string[]>;
  teams: Record<string, UCLTeam>;
  fixtures: UCLFixture[];
  currentMatchday: number;
  table: UCLTableRow[];
  playoffs: KnockoutTie[];
  r16: KnockoutTie[];
  qf: KnockoutTie[];
  sf: KnockoutTie[];
  final: KnockoutTie | null;
  championId: string | null;
  userEliminated: boolean;
  userMatchPlayed: Record<number, boolean>;
}
