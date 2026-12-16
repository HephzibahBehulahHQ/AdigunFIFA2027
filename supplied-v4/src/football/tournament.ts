import { Competition, Team } from "./types";
import { teamsForCompetition } from "../data/leagues";

export interface Fixture {
  homeId: string;
  awayId: string;
  homeGoals?: number;
  awayGoals?: number;
  played: boolean;
}

export interface LeagueTableRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export function generateLeagueFixtures(teamIds: string[]): Fixture[] {
  const fixtures: Fixture[] = [];
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      fixtures.push({ homeId: teamIds[i], awayId: teamIds[j], played: false });
      fixtures.push({ homeId: teamIds[j], awayId: teamIds[i], played: false });
    }
  }
  return fixtures;
}

export function computeTable(
  fixtures: Fixture[],
  teamIds: string[],
): LeagueTableRow[] {
  const rows: Record<string, LeagueTableRow> = {};
  teamIds.forEach((id) => {
    rows[id] = {
      teamId: id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    };
  });
  for (const f of fixtures) {
    if (!f.played || f.homeGoals == null || f.awayGoals == null) continue;
    const h = rows[f.homeId],
      a = rows[f.awayId];
    h.played++;
    a.played++;
    h.gf += f.homeGoals;
    h.ga += f.awayGoals;
    a.gf += f.awayGoals;
    a.ga += f.homeGoals;
    if (f.homeGoals > f.awayGoals) {
      h.won++;
      h.points += 3;
      a.lost++;
    } else if (f.homeGoals < f.awayGoals) {
      a.won++;
      a.points += 3;
      h.lost++;
    } else {
      h.drawn++;
      a.drawn++;
      h.points++;
      a.points++;
    }
  }
  return Object.values(rows).sort(
    (a, b) => b.points - a.points || b.gf - b.ga - (a.gf - a.ga),
  );
}
