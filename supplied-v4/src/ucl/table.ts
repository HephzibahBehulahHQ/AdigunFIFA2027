import { UCLFixture, UCLTableRow } from "./types";
import { UCL_TEAMS, TEAMS_BY_ID } from "./teams";

export function computeTable(fixtures: UCLFixture[]): UCLTableRow[] {
  const rows: Record<string, UCLTableRow> = {};
  for (const t of UCL_TEAMS) {
    rows[t.id] = {
      teamId: t.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      awayGoals: 0,
      awayWins: 0,
    };
  }
  for (const f of fixtures) {
    if (!f.played || f.homeGoals == null || f.awayGoals == null) continue;
    const h = rows[f.homeId];
    const a = rows[f.awayId];
    h.played++;
    a.played++;
    h.gf += f.homeGoals;
    h.ga += f.awayGoals;
    a.gf += f.awayGoals;
    a.ga += f.homeGoals;
    h.gd = h.gf - h.ga;
    a.gd = a.gf - a.ga;
    a.awayGoals += f.awayGoals;

    if (f.homeGoals > f.awayGoals) {
      h.won++;
      h.points += 3;
      a.lost++;
    } else if (f.homeGoals < f.awayGoals) {
      a.won++;
      a.points += 3;
      a.awayWins++;
      h.lost++;
    } else {
      h.drawn++;
      a.drawn++;
      h.points++;
      a.points++;
    }
  }

  // Sort by UEFA tiebreakers
  return Object.values(rows).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    if (b.awayGoals !== a.awayGoals) return b.awayGoals - a.awayGoals;
    if (b.won !== a.won) return b.won - a.won;
    if (b.awayWins !== a.awayWins) return b.awayWins - a.awayWins;
    return (
      (TEAMS_BY_ID[b.teamId]?.coefficient ?? 0) -
      (TEAMS_BY_ID[a.teamId]?.coefficient ?? 0)
    );
  });
}

export function qualifiedDirect(table: UCLTableRow[]): string[] {
  return table.slice(0, 8).map((r) => r.teamId);
}

export function qualifiedPlayoff(table: UCLTableRow[]): string[] {
  return table.slice(8, 24).map((r) => r.teamId);
}

export function eliminated(table: UCLTableRow[]): string[] {
  return table.slice(24).map((r) => r.teamId);
}
