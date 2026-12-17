import { UCLFixture, UCLTeam } from "./types";
import { UCL_TEAMS, potsByNumber } from "./teams";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateSwissFixtures(): UCLFixture[] {
  const pots = potsByNumber();
  const fixtures: UCLFixture[] = [];
  const perTeamHome: Record<string, number> = {};
  const perTeamAway: Record<string, number> = {};
  const playedPairs = new Set<string>();

  for (const t of UCL_TEAMS) {
    perTeamHome[t.id] = 0;
    perTeamAway[t.id] = 0;
  }

  // Each team plays 2 teams from each pot (1 home, 1 away)
  // We generate 8 matchdays by pairing teams across pots
  for (let matchday = 1; matchday <= 8; matchday++) {
    const mdFixtures: UCLFixture[] = [];
    const used = new Set<string>();

    // Determine which pots to pair for this matchday
    // MD1-2: Pot1 vs Pot4, Pot2 vs Pot3
    // MD3-4: Pot1 vs Pot3, Pot2 vs Pot4
    // MD5-6: Pot1 vs Pot2, Pot3 vs Pot4
    // MD7-8: same as MD1-2
    const potPairs: [1 | 2 | 3 | 4, 1 | 2 | 3 | 4][] =
      matchday <= 2
        ? [
            [1, 4],
            [2, 3],
          ]
        : matchday <= 4
          ? [
              [1, 3],
              [2, 4],
            ]
          : matchday <= 6
            ? [
                [1, 2],
                [3, 4],
              ]
            : [
                [1, 4],
                [2, 3],
              ];

    for (const [p1, p2] of potPairs) {
      const a = shuffle(pots[p1].filter((id) => !used.has(id)));
      const b = shuffle(pots[p2].filter((id) => !used.has(id)));
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const homeId = a[i];
        const awayId = b[i];
        const pairKey = [homeId, awayId].sort().join("-");
        if (playedPairs.has(pairKey)) continue;
        // Enforce home/away balance (max 4 each across 8)
        const shouldSwap = perTeamHome[homeId] >= 4 || perTeamAway[awayId] >= 4;
        const finalHome = shouldSwap ? awayId : homeId;
        const finalAway = shouldSwap ? homeId : awayId;
        playedPairs.add([finalHome, finalAway].sort().join("-"));
        used.add(finalHome);
        used.add(finalAway);
        perTeamHome[finalHome]++;
        perTeamAway[finalAway]++;
        mdFixtures.push({
          id: `md${matchday}-${finalHome}-${finalAway}`,
          matchday,
          homeId: finalHome,
          awayId: finalAway,
          homeGoals: null,
          awayGoals: null,
          played: false,
          isUserMatch: false,
        });
      }
    }
    fixtures.push(...mdFixtures);
  }
  return fixtures;
}

export function matchdayFixtures(fixtures: UCLFixture[], md: number) {
  return fixtures.filter((f) => f.matchday === md);
}
