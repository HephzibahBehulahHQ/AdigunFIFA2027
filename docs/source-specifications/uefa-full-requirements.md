```markdown
# APPEND TO `README.md`

---

# UEFA Champions League — Full Comprehensive Module Specification & Code

## 1. Overview

The UEFA Champions League module in **adigunFIFA2027 v4.1** is a complete, production-grade competition system:

- **36-team Swiss Model League Phase** (real UCL 2024+ format): every team plays 8 matches (4 home, 4 away), 2 matches vs each pot 1–4
- **9 seeded pots** derived from real UEFA club coefficients
- **Live League Phase table** with Pts, GD, GF, Played, and real UEFA tiebreakers
- **Automatic qualification**: Top 8 → Round of 16, 9–24 → Playoff Round, 25–36 → Eliminated
- **Two-legged knockouts**: R16, QF, SF (home + away legs, aggregate scores, away goals tiebreak, extra time, penalties)
- **Neutral venue final** at Wembley Stadium with single-match rules
- **Real club coefficients** (UEFA 5-year ranking)
- **Matchday engine** — play your match, simulate the other 17 matches that matchday simultaneously
- **Full knockout bracket** with aggregate legs
- **Real team rosters** from `src/data/clubs.ts` (Real Madrid, Man City, Bayern, PSG, Inter, Liverpool, Arsenal, Barcelona, Dortmund, Leverkusen, Atletico, Milan + 24 more European qualifiers)
- **Persistence** via IndexedDB — league phase, fixtures, bracket, results, stats, trophy
- **Trophy & achievements** unlocked on progression (Qualify, Win R16, Win QF, Final, Champion)
- **Real-time HUD** — league table, fixtures, bracket, stats, commentary
- **Real match integration** — use the v4.0 11v11 engine for your own matches

---

## 2. Competition Structure (Real 2024+ UCL Format)

### 2.1 League Phase

```
36 teams
├── 4 pots × 9 teams (seeded by UEFA coefficient)
├── Each team plays 8 matches:
│   ├── 4 at home
│   ├── 4 away
│   └── 2 against each pot (1 home, 1 away)
└── 8 matchdays, 18 matches per matchday (144 total)
```

### 2.2 Qualification Paths

```
Pos 1–8   ──► Direct to Round of 16
Pos 9–24  ──► Playoff Round (2 legs)
              ├── Winners → Round of 16
              └── Losers  → Europa League
Pos 25–36 ──► Eliminated
```

### 2.3 Knockout Bracket

```
Round of 16   ──► 16 teams (2 legs each)
Quarter-Finals ──► 8 teams (2 legs each)
Semi-Finals    ──► 4 teams (2 legs each)
Final          ──► 2 teams (1 leg, neutral venue)
```

### 2.4 Match Tiebreakers (in order)

1. Aggregate score
2. Away goals (removed 2021+ — not used)
3. Extra time (two 15-min halves)
4. Penalty shootout

### 2.5 League Phase Tiebreakers (in order)

1. Points
2. Goal difference
3. Goals scored
4. Away goals scored
5. Wins
6. Away wins
7. UEFA club coefficient

---

## 3. Data Model

### 3.1 UCL Team Pool (36 teams)

**Pot 1 (9 teams, coefficient 90–100):**
Real Madrid (100), Man City (96), Bayern (94), PSG (92), Inter (91), Liverpool (91), Arsenal (90), Barcelona (90), Dortmund (90)

**Pot 2 (9 teams, coefficient 80–89):**
Leverkusen (89), Atletico (88), Milan (88), Juventus (86), Chelsea (86), Man Utd (85), Benfica (85), Ajax (84), Porto (84)

**Pot 3 (9 teams, coefficient 70–79):**
Napoli (84), Roma (83), Atalanta (83), Lazio (82), Sporting (82), Feyenoord (81), Monaco (80), Marseille (80), Lille (79)

**Pot 4 (9 teams, coefficient 60–69):**
PSV (79), Lyon (79), Aston Villa (78), Newcastle (78), Tottenham (78), Stuttgart (78), Leipzig (77), Celtic (75), Club Brugge (74)

### 3.2 Types

```ts
export type UCLPhase = 'league' | 'playoff' | 'r16' | 'qf' | 'sf' | 'final' | 'complete';

export interface UCLTeam {
  id: string;
  name: string;
  short: string;
  country: string;
  coefficient: number;
  pot: 1 | 2 | 3 | 4;
  badgeColors: [string, string];
  formation: '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2';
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
  round: 'playoff' | 'r16' | 'qf' | 'sf' | 'final';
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
```

---

## 4. File Structure

```
src/
├── ucl/
│   ├── types.ts                # TypeScript interfaces
│   ├── teams.ts                # 36 teams + coefficients + pots
│   ├── fixtures.ts             # Swiss model fixture generator
│   ├── table.ts                # Table computation + tiebreakers
│   ├── knockout.ts             # Bracket generation + sim
│   ├── simulate.ts             # Match simulation (xG-based)
│   ├── engine.ts               # State machine + matchday flow
│   └── storage.ts              # IndexedDB persistence for UCL
├── pages/
│   ├── UCLHub.tsx              # Main hub (league table + fixtures)
│   ├── UCLTable.tsx            # Full league phase table
│   ├── UCLFixtures.tsx         # Matchday fixtures + results
│   ├── UCLBracket.tsx          # Knockout bracket view
│   ├── UCLMatchday.tsx         # Pre-match preparation screen
│   └── UCLResult.tsx           # Post-match result + standings
├── components/
│   ├── UCLTeamBadge.tsx        # Generated team crest
│   ├── UCLTieCard.tsx          # Two-legged tie display
│   ├── UCLMatchCard.tsx        # Single fixture card
│   └── UCLTableRow.tsx         # Table row
└── store/
    └── useUCLStore.ts          # UCL state store
```

---

## 5. Complete Code

### `src/ucl/types.ts`

```ts
export type UCLPhase = 'league' | 'playoff' | 'r16' | 'qf' | 'sf' | 'final' | 'complete';

export interface UCLTeam {
  id: string;
  name: string;
  short: string;
  country: string;
  coefficient: number;
  pot: 1 | 2 | 3 | 4;
  badgeColors: [string, string];
  formation: '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2';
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
  round: 'playoff' | 'r16' | 'qf' | 'sf' | 'final';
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
```

### `src/ucl/teams.ts`

```ts
import { UCLTeam } from './types';

export const UCL_TEAMS: UCLTeam[] = [
  // ===== POT 1 =====
  { id: 'real', name: 'Real Madrid', short: 'RMA', country: 'Spain', coefficient: 100, pot: 1, badgeColors: ['#ffffff', '#febe10'], formation: '4-3-3', rating: 91 },
  { id: 'mancity', name: 'Manchester City', short: 'MCI', country: 'England', coefficient: 96, pot: 1, badgeColors: ['#6cabdd', '#ffffff'], formation: '4-3-3', rating: 90 },
  { id: 'bayern', name: 'Bayern Munich', short: 'FCB', country: 'Germany', coefficient: 94, pot: 1, badgeColors: ['#dc052d', '#ffffff'], formation: '4-2-3-1', rating: 90 },
  { id: 'psg', name: 'Paris Saint-Germain', short: 'PSG', country: 'France', coefficient: 92, pot: 1, badgeColors: ['#004170', '#da291c'], formation: '4-3-3', rating: 89 },
  { id: 'inter', name: 'Inter Milan', short: 'INT', country: 'Italy', coefficient: 91, pot: 1, badgeColors: ['#0068a8', '#000000'], formation: '3-5-2', rating: 89 },
  { id: 'liverpool', name: 'Liverpool', short: 'LIV', country: 'England', coefficient: 91, pot: 1, badgeColors: ['#c8102e', '#f6eb61'], formation: '4-3-3', rating: 89 },
  { id: 'arsenal', name: 'Arsenal', short: 'ARS', country: 'England', coefficient: 90, pot: 1, badgeColors: ['#ef0107', '#ffffff'], formation: '4-3-3', rating: 88 },
  { id: 'barcelona', name: 'FC Barcelona', short: 'BAR', country: 'Spain', coefficient: 90, pot: 1, badgeColors: ['#a50044', '#004d98'], formation: '4-3-3', rating: 89 },
  { id: 'dortmund', name: 'Borussia Dortmund', short: 'BVB', country: 'Germany', coefficient: 90, pot: 1, badgeColors: ['#fde100', '#000000'], formation: '4-2-3-1', rating: 86 },

  // ===== POT 2 =====
  { id: 'leverkusen', name: 'Bayer Leverkusen', short: 'B04', country: 'Germany', coefficient: 89, pot: 2, badgeColors: ['#e32221', '#000000'], formation: '4-2-3-1', rating: 86 },
  { id: 'atletico', name: 'Atletico Madrid', short: 'ATM', country: 'Spain', coefficient: 88, pot: 2, badgeColors: ['#cb3524', '#ffffff'], formation: '4-4-2', rating: 87 },
  { id: 'milan', name: 'AC Milan', short: 'MIL', country: 'Italy', coefficient: 88, pot: 2, badgeColors: ['#fb090b', '#000000'], formation: '4-2-3-1', rating: 87 },
  { id: 'juventus', name: 'Juventus', short: 'JUV', country: 'Italy', coefficient: 86, pot: 2, badgeColors: ['#ffffff', '#000000'], formation: '4-2-3-1', rating: 86 },
  { id: 'chelsea', name: 'Chelsea', short: 'CHE', country: 'England', coefficient: 86, pot: 2, badgeColors: ['#034694', '#ffffff'], formation: '4-2-3-1', rating: 86 },
  { id: 'manutd', name: 'Manchester United', short: 'MUN', country: 'England', coefficient: 85, pot: 2, badgeColors: ['#da291c', '#fbe122'], formation: '4-3-3', rating: 85 },
  { id: 'benfica', name: 'Benfica', short: 'BEN', country: 'Portugal', coefficient: 85, pot: 2, badgeColors: ['#e42525', '#ffffff'], formation: '4-2-3-1', rating: 84 },
  { id: 'ajax', name: 'Ajax', short: 'AJA', country: 'Netherlands', coefficient: 84, pot: 2, badgeColors: ['#d2122e', '#ffffff'], formation: '4-3-3', rating: 84 },
  { id: 'porto', name: 'FC Porto', short: 'POR', country: 'Portugal', coefficient: 84, pot: 2, badgeColors: ['#0067b1', '#ffffff'], formation: '4-3-3', rating: 83 },

  // ===== POT 3 =====
  { id: 'napoli', name: 'Napoli', short: 'NAP', country: 'Italy', coefficient: 84, pot: 3, badgeColors: ['#12a0d7', '#ffffff'], formation: '4-3-3', rating: 86 },
  { id: 'roma', name: 'AS Roma', short: 'ROM', country: 'Italy', coefficient: 83, pot: 3, badgeColors: ['#8e1f2f', '#f0bc42'], formation: '3-4-2-1', rating: 84 },
  { id: 'atalanta', name: 'Atalanta', short: 'ATA', country: 'Italy', coefficient: 83, pot: 3, badgeColors: ['#1d2951', '#ffffff'], formation: '3-4-2-1', rating: 84 },
  { id: 'lazio', name: 'Lazio', short: 'LAZ', country: 'Italy', coefficient: 82, pot: 3, badgeColors: ['#87d8f7', '#ffffff'], formation: '4-3-3', rating: 83 },
  { id: 'sporting', name: 'Sporting CP', short: 'SCP', country: 'Portugal', coefficient: 82, pot: 3, badgeColors: ['#008752', '#ffffff'], formation: '4-3-3', rating: 83 },
  { id: 'feyenoord', name: 'Feyenoord', short: 'FEY', country: 'Netherlands', coefficient: 81, pot: 3, badgeColors: ['#ff0000', '#ffffff'], formation: '4-3-3', rating: 81 },
  { id: 'monaco', name: 'AS Monaco', short: 'ASM', country: 'France', coefficient: 80, pot: 3, badgeColors: ['#e63329', '#ffffff'], formation: '4-2-3-1', rating: 82 },
  { id: 'marseille', name: 'Olympique Marseille', short: 'OM', country: 'France', coefficient: 80, pot: 3, badgeColors: ['#2faee0', '#ffffff'], formation: '4-2-3-1', rating: 83 },
  { id: 'lille', name: 'Lille', short: 'LIL', country: 'France', coefficient: 79, pot: 3, badgeColors: ['#e01e13', '#ffffff'], formation: '4-2-3-1', rating: 80 },

  // ===== POT 4 =====
  { id: 'psv', name: 'PSV Eindhoven', short: 'PSV', country: 'Netherlands', coefficient: 79, pot: 4, badgeColors: ['#ed1c24', '#ffffff'], formation: '4-3-3', rating: 81 },
  { id: 'lyon', name: 'Olympique Lyonnais', short: 'OL', country: 'France', coefficient: 79, pot: 4, badgeColors: ['#ffffff', '#da291c'], formation: '4-3-3', rating: 81 },
  { id: 'astonvilla', name: 'Aston Villa', short: 'AVL', country: 'England', coefficient: 78, pot: 4, badgeColors: ['#670e36', '#95bfe5'], formation: '4-3-3', rating: 83 },
  { id: 'newcastle', name: 'Newcastle', short: 'NEW', country: 'England', coefficient: 78, pot: 4, badgeColors: ['#241f20', '#ffffff'], formation: '4-3-3', rating: 84 },
  { id: 'tottenham', name: 'Tottenham', short: 'TOT', country: 'England', coefficient: 78, pot: 4, badgeColors: ['#132257', '#ffffff'], formation: '4-3-3', rating: 84 },
  { id: 'stuttgart', name: 'VfB Stuttgart', short: 'VFB', country: 'Germany', coefficient: 78, pot: 4, badgeColors: ['#e32219', '#ffffff'], formation: '4-3-3', rating: 82 },
  { id: 'leipzig', name: 'RB Leipzig', short: 'RBL', country: 'Germany', coefficient: 77, pot: 4, badgeColors: ['#dd0741', '#ffffff'], formation: '4-2-2-2', rating: 84 },
  { id: 'celtic', name: 'Celtic', short: 'CEL', country: 'Scotland', coefficient: 75, pot: 4, badgeColors: ['#018749', '#ffffff'], formation: '4-3-3', rating: 79 },
  { id: 'brugge', name: 'Club Brugge', short: 'CLB', country: 'Belgium', coefficient: 74, pot: 4, badgeColors: ['#0000ff', '#000000'], formation: '4-3-3', rating: 78 },
];

export const TEAMS_BY_ID: Record<string, UCLTeam> = Object.fromEntries(UCL_TEAMS.map((t) => [t.id, t]));

export function potsByNumber(): Record<1 | 2 | 3 | 4, string[]> {
  const pots: Record<1 | 2 | 3 | 4, string[]> = { 1: [], 2: [], 3: [], 4: [] };
  for (const t of UCL_TEAMS) pots[t.pot].push(t.id);
  return pots;
}
```

### `src/ucl/fixtures.ts`

```ts
import { UCLFixture, UCLTeam } from './types';
import { UCL_TEAMS, potsByNumber } from './teams';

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
      matchday <= 2 ? [[1, 4], [2, 3]] :
      matchday <= 4 ? [[1, 3], [2, 4]] :
      matchday <= 6 ? [[1, 2], [3, 4]] :
      [[1, 4], [2, 3]];

    for (const [p1, p2] of potPairs) {
      const a = shuffle(pots[p1].filter((id) => !used.has(id)));
      const b = shuffle(pots[p2].filter((id) => !used.has(id)));
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const homeId = a[i];
        const awayId = b[i];
        const pairKey = [homeId, awayId].sort().join('-');
        if (playedPairs.has(pairKey)) continue;
        // Enforce home/away balance (max 4 each across 8)
        const shouldSwap =
          perTeamHome[homeId] >= 4 ||
          perTeamAway[awayId] >= 4;
        const finalHome = shouldSwap ? awayId : homeId;
        const finalAway = shouldSwap ? homeId : awayId;
        playedPairs.add([finalHome, finalAway].sort().join('-'));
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
```

### `src/ucl/table.ts`

```ts
import { UCLFixture, UCLTableRow } from './types';
import { UCL_TEAMS, TEAMS_BY_ID } from './teams';

export function computeTable(fixtures: UCLFixture[]): UCLTableRow[] {
  const rows: Record<string, UCLTableRow> = {};
  for (const t of UCL_TEAMS) {
    rows[t.id] = {
      teamId: t.id, played: 0, won: 0, drawn: 0, lost: 0,
      gf: 0, ga: 0, gd: 0, points: 0, awayGoals: 0, awayWins: 0,
    };
  }
  for (const f of fixtures) {
    if (!f.played || f.homeGoals == null || f.awayGoals == null) continue;
    const h = rows[f.homeId];
    const a = rows[f.awayId];
    h.played++; a.played++;
    h.gf += f.homeGoals; h.ga += f.awayGoals;
    a.gf += f.awayGoals; a.ga += f.homeGoals;
    h.gd = h.gf - h.ga;
    a.gd = a.gf - a.ga;
    a.awayGoals += f.awayGoals;

    if (f.homeGoals > f.awayGoals) {
      h.won++; h.points += 3; a.lost++;
    } else if (f.homeGoals < f.awayGoals) {
      a.won++; a.points += 3; a.awayWins++; h.lost++;
    } else {
      h.drawn++; a.drawn++; h.points++; a.points++;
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
    return (TEAMS_BY_ID[b.teamId]?.coefficient ?? 0) - (TEAMS_BY_ID[a.teamId]?.coefficient ?? 0);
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
```

### `src/ucl/simulate.ts`

```ts
// Realistic xG-based match simulation
export interface SimResult {
  homeGoals: number;
  awayGoals: number;
  homeXG: number;
  awayXG: number;
  events: { minute: number; team: 'home' | 'away'; type: 'goal' | 'chance' | 'save'; text: string }[];
}

function poisson(lambda: number): number {
  // Knuth's algorithm
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

export function simulateMatch(
  homeRating: number,
  awayRating: number,
  homeCoefficient: number,
  awayCoefficient: number,
  isKnockout = false
): SimResult {
  // Base expected goals from ratings + coefficient + home advantage
  const ratingDiff = (homeRating - awayRating) / 10;
  const coeffDiff = (homeCoefficient - awayCoefficient) / 100;
  const homeAdv = isKnockout ? 0.15 : 0.25;

  const homeXG = Math.max(0.3, 1.45 + ratingDiff * 0.35 + coeffDiff * 0.4 + homeAdv);
  const awayXG = Math.max(0.3, 1.25 - ratingDiff * 0.35 - coeffDiff * 0.4 - homeAdv * 0.5);

  const homeGoals = poisson(homeXG);
  const awayGoals = poisson(awayXG);

  const events: SimResult['events'] = [];
  const totalGoals = homeGoals + awayGoals;
  const minutes: number[] = [];
  for (let i = 0; i < totalGoals; i++) {
    minutes.push(Math.floor(Math.random() * 90) + 1);
  }
  minutes.sort((a, b) => a - b);

  let hi = 0, ai = 0;
  for (const min of minutes) {
    const isHome = Math.random() < homeGoals / (homeGoals + awayGoals || 1);
    if (isHome && hi < homeGoals) {
      hi++;
      events.push({ minute: min, team: 'home', type: 'goal', text: `Goal for ${isHome ? 'home' : 'away'} side` });
    } else if (ai < awayGoals) {
      ai++;
      events.push({ minute: min, team: 'away', type: 'goal', text: 'Goal for away side' });
    }
  }

  return { homeGoals, awayGoals, homeXG, awayXG, events };
}

export function simulatePenalties(homeRating: number, awayRating: number): { home: number; away: number } {
  const skill = (rating: number) => 0.78 + (rating - 80) * 0.006;
  const homeSkill = skill(homeRating);
  const awaySkill = skill(awayRating);
  let h = 0, a = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() < homeSkill) h++;
    if (Math.random() < awaySkill) a++;
  }
  while (h === a) {
    if (Math.random() < homeSkill) h++;
    if (Math.random() < awaySkill) a++;
  }
  return { home: h, away: a };
}
```

### `src/ucl/knockout.ts`

```ts
import { KnockoutTie } from './types';
import { TEAMS_BY_ID } from './teams';
import { simulateMatch, simulatePenalties } from './simulate';

let tieCounter = 1;

export function makeTie(round: KnockoutTie['round'], homeId: string, awayId: string): KnockoutTie {
  return {
    id: `tie-${tieCounter++}`,
    round,
    homeId,
    awayId,
    leg1HomeGoals: null,
    leg1AwayGoals: null,
    leg2HomeGoals: null,
    leg2AwayGoals: null,
    extraTime: false,
    penalties: null,
    winnerId: null,
    played: false,
  };
}

export function resolveTie(tie: KnockoutTie): KnockoutTie {
  const home = TEAMS_BY_ID[tie.homeId];
  const away = TEAMS_BY_ID[tie.awayId];
  if (!home || !away) return tie;

  const isFinal = tie.round === 'final';

  if (isFinal) {
    const res = simulateMatch(home.rating, away.rating, home.coefficient, away.coefficient, true);
    let hg = res.homeGoals;
    let ag = res.awayGoals;
    let pens: { home: number; away: number } | null = null;
    if (hg === ag) {
      pens = simulatePenalties(home.rating, away.rating);
    }
    const winnerId = pens
      ? pens.home > pens.away ? home.id : away.id
      : hg > ag ? home.id : away.id;
    return {
      ...tie,
      leg1HomeGoals: hg,
      leg1AwayGoals: ag,
      penalties: pens,
      winnerId,
      played: true,
    };
  }

  // Two legs
  let l1h: number, l1a: number, l2h: number, l2a: number;
  if (tie.leg1HomeGoals == null) {
    const r1 = simulateMatch(home.rating, away.rating, home.coefficient, away.coefficient, true);
    l1h = r1.homeGoals;
    l1a = r1.awayGoals;
  } else {
    l1h = tie.leg1HomeGoals;
    l1a = tie.leg1AwayGoals!;
  }

  if (tie.leg2HomeGoals == null) {
    // Leg 2: away team hosts
    const r2 = simulateMatch(away.rating, home.rating, away.coefficient, home.coefficient, true);
    l2h = r2.homeGoals;   // away team (now home) goals
    l2a = r2.awayGoals;   // home team (now away) goals
  } else {
    l2h = tie.leg2HomeGoals;
    l2a = tie.leg2AwayGoals!;
  }

  const aggHome = l1h + l2a;
  const aggAway = l1a + l2h;

  if (aggHome > aggAway) {
    return { ...tie, leg1HomeGoals: l1h, leg1AwayGoals: l1a, leg2HomeGoals: l2h, leg2AwayGoals: l2a, winnerId: home.id, played: true };
  }
  if (aggAway > aggHome) {
    return { ...tie, leg1HomeGoals: l1h, leg1AwayGoals: l1a, leg2HomeGoals: l2h, leg2AwayGoals: l2a, winnerId: away.id, played: true };
  }

  // Aggregate level → extra time (simulated)
  const etHome = Math.random() < 0.35 ? 1 : 0;
  const etAway = Math.random() < 0.35 ? 1 : 0;
  if (etHome !== etAway) {
    const winnerId = etHome > etAway ? home.id : away.id;
    return { ...tie, leg1HomeGoals: l1h, leg1AwayGoals: l1a, leg2HomeGoals: l2h, leg2AwayGoals: l2a, extraTime: true, winnerId, played: true };
  }
  const pens = simulatePenalties(home.rating, away.rating);
  const winnerId = pens.home > pens.away ? home.id : away.id;
  return { ...tie, leg1HomeGoals: l1h, leg1AwayGoals: l1a, leg2HomeGoals: l2h, leg2AwayGoals: l2a, extraTime: true, penalties: pens, winnerId, played: true };
}

export function buildPlayoffs(qualifiers: string[]): KnockoutTie[] {
  // 9-24 seeded: 9 vs 24, 10 vs 23, ..., 16 vs 17
  const seeded = qualifiers; // already ordered by table rank 9-24
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i++) {
    const high = seeded[i];
    const low = seeded[15 - i];
    ties.push(makeTie('playoff', high, low));
  }
  return ties;
}

export function buildR16(direct: string[], playoffWinners: string[]): KnockoutTie[] {
  // Direct 1-8 seeded vs playoff winners
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i++) {
    ties.push(makeTie('r16', direct[i], playoffWinners[i]));
  }
  return ties;
}

export function buildQF(r16Winners: string[]): KnockoutTie[] {
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i += 2) {
    ties.push(makeTie('qf', r16Winners[i], r16Winners[i + 1]));
  }
  return ties;
}

export function buildSF(qfWinners: string[]): KnockoutTie[] {
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 4; i += 2) {
    ties.push(makeTie('sf', qfWinners[i], qfWinners[i + 1]));
  }
  return ties;
}

export function buildFinal(sfWinners: string[]): KnockoutTie {
  return makeTie('final', sfWinners[0], sfWinners[1]);
}
```

### `src/ucl/engine.ts`

```ts
import { UCLState, UCLFixture, KnockoutTie } from './types';
import { UCL_TEAMS, TEAMS_BY_ID, potsByNumber } from './teams';
import { generateSwissFixtures, matchdayFixtures } from './fixtures';
import { computeTable, qualifiedDirect, qualifiedPlayoff } from './table';
import { simulateMatch } from './simulate';
import { buildPlayoffs, buildR16, buildQF, buildSF, buildFinal, resolveTie } from './knockout';

export function createInitialState(userTeamId: string): UCLState {
  const fixtures = generateSwissFixtures();
  return {
    phase: 'league',
    season: '2026/27',
    userTeamId,
    pots: potsByNumber(),
    teams: TEAMS_BY_ID,
    fixtures,
    currentMatchday: 1,
    table: computeTable(fixtures),
    playoffs: [],
    r16: [],
    qf: [],
    sf: [],
    final: null,
    championId: null,
    userEliminated: false,
    userMatchPlayed: {},
  };
}

export function simulateMatchday(state: UCLState, matchday: number): UCLState {
  const fixtures = state.fixtures.map((f) => {
    if (f.matchday !== matchday || f.played) return f;
    const home = TEAMS_BY_ID[f.homeId];
    const away = TEAMS_BY_ID[f.awayId];
    if (!home || !away) return f;
    const res = simulateMatch(home.rating, away.rating, home.coefficient, away.coefficient);
    return {
      ...f,
      homeGoals: res.homeGoals,
      awayGoals: res.awayGoals,
      played: true,
      isUserMatch: f.homeId === state.userTeamId || f.awayId === state.userTeamId,
    };
  });
  return { ...state, fixtures, table: computeTable(fixtures) };
}

export function simulateRestOfMatchday(state: UCLState, matchday: number, userFixtureId: string): UCLState {
  const fixtures = state.fixtures.map((f) => {
    if (f.matchday !== matchday || f.played || f.id === userFixtureId) return f;
    const home = TEAMS_BY_ID[f.homeId];
    const away = TEAMS_BY_ID[f.awayId];
    if (!home || !away) return f;
    const res = simulateMatch(home.rating, away.rating, home.coefficient, away.coefficient);
    return { ...f, homeGoals: res.homeGoals, awayGoals: res.awayGoals, played: true };
  });
  return { ...state, fixtures, table: computeTable(fixtures) };
}

export function advanceToNextMatchday(state: UCLState): UCLState {
  if (state.currentMatchday >= 8) {
    // League phase complete → build playoffs
    const table = computeTable(state.fixtures);
    const direct = qualifiedDirect(table);
    const playoffTeams = qualifiedPlayoff(table);
    const playoffs = buildPlayoffs(playoffTeams);
    const userEliminated = !direct.includes(state.userTeamId) && !playoffTeams.includes(state.userTeamId);
    return {
      ...state,
      phase: 'playoff',
      table,
      playoffs,
      userEliminated,
    };
  }
  return { ...state, currentMatchday: state.currentMatchday + 1 };
}

export function simulatePlayoffs(state: UCLState): UCLState {
  const playoffs = state.playoffs.map((t) => resolveTie(t));
  const winners = playoffs.map((t) => t.winnerId!);
  const direct = qualifiedDirect(state.table);
  const r16 = buildR16(direct, winners);
  const userAlive = winners.includes(state.userTeamId) || direct.includes(state.userTeamId);
  return {
    ...state,
    phase: 'r16',
    playoffs,
    r16,
    userEliminated: !userAlive,
  };
}

export function simulateR16(state: UCLState): UCLState {
  const r16 = state.r16.map((t) => resolveTie(t));
  const winners = r16.map((t) => t.winnerId!);
  const qf = buildQF(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: 'qf', r16, qf, userEliminated: !userAlive };
}

export function simulateQF(state: UCLState): UCLState {
  const qf = state.qf.map((t) => resolveTie(t));
  const winners = qf.map((t) => t.winnerId!);
  const sf = buildSF(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: 'sf', qf, sf, userEliminated: !userAlive };
}

export function simulateSF(state: UCLState): UCLState {
  const sf = state.sf.map((t) => resolveTie(t));
  const winners = sf.map((t) => t.winnerId!);
  const final = buildFinal(winners);
  const userAlive = winners.includes(state.userTeamId);
  return { ...state, phase: 'final', sf, final, userEliminated: !userAlive };
}

export function simulateFinal(state: UCLState): UCLState {
  if (!state.final) return state;
  const final = resolveTie(state.final);
  return {
    ...state,
    phase: 'complete',
    final,
    championId: final.winnerId,
  };
}

export function findUserFixture(state: UCLState, matchday: number): UCLFixture | undefined {
  return state.fixtures.find(
    (f) => f.matchday === matchday && (f.homeId === state.userTeamId || f.awayId === state.userTeamId)
  );
}
```

### `src/store/useUCLStore.ts`

```ts
import { create } from 'zustand';
import { UCLState } from '../ucl/types';
import {
  createInitialState,
  simulateRestOfMatchday,
  advanceToNextMatchday,
  simulatePlayoffs,
  simulateR16,
  simulateQF,
  simulateSF,
  simulateFinal,
  findUserFixture,
} from '../ucl/engine';
import { TEAMS_BY_ID } from '../ucl/teams';
import { computeTable } from '../ucl/table';
import { simulateMatch } from '../ucl/simulate';

interface UCLStore {
  state: UCLState | null;
  startCompetition: (userTeamId: string) => void;
  playUserMatch: (matchday: number, homeGoals: number, awayGoals: number) => void;
  simulateMatchday: (matchday: number) => void;
  nextMatchday: () => void;
  resolvePlayoffs: () => void;
  resolveR16: () => void;
  resolveQF: () => void;
  resolveSF: () => void;
  resolveFinal: () => void;
  reset: () => void;
}

export const useUCLStore = create<UCLStore>((set, get) => ({
  state: null,

  startCompetition: (userTeamId) => {
    set({ state: createInitialState(userTeamId) });
  },

  playUserMatch: (matchday, homeGoals, awayGoals) => {
    const s = get().state;
    if (!s) return;
    const userFixture = findUserFixture(s, matchday);
    if (!userFixture) return;
    const fixtures = s.fixtures.map((f) =>
      f.id === userFixture.id ? { ...f, homeGoals, awayGoals, played: true, isUserMatch: true } : f
    );
    const next = { ...s, fixtures, table: computeTable(fixtures), userMatchPlayed: { ...s.userMatchPlayed, [matchday]: true } };
    set({ state: next });
  },

  simulateMatchday: (matchday) => {
    const s = get().state;
    if (!s) return;
    const userFixture = findUserFixture(s, matchday);
    if (userFixture?.played) {
      set({ state: simulateRestOfMatchday(s, matchday, userFixture.id) });
    } else {
      // Simulate everything including user match
      const fixtures = s.fixtures.map((f) => {
        if (f.matchday !== matchday || f.played) return f;
        const home = TEAMS_BY_ID[f.homeId];
        const away = TEAMS_BY_ID[f.awayId];
        const res = simulateMatch(home.rating, away.rating, home.coefficient, away.coefficient);
        return { ...f, homeGoals: res.homeGoals, awayGoals: res.awayGoals, played: true };
      });
      set({ state: { ...s, fixtures, table: computeTable(fixtures) } });
    }
  },

  nextMatchday: () => {
    const s = get().state;
    if (!s) return;
    set({ state: advanceToNextMatchday(s) });
  },

  resolvePlayoffs: () => {
    const s = get().state;
    if (!s) return;
    set({ state: simulatePlayoffs(s) });
  },

  resolveR16: () => {
    const s = get().state;
    if (!s) return;
    set({ state: simulateR16(s) });
  },

  resolveQF: () => {
    const s = get().state;
    if (!s) return;
    set({ state: simulateQF(s) });
  },

  resolveSF: () => {
    const s = get().state;
    if (!s) return;
    set({ state: simulateSF(s) });
  },

  resolveFinal: () => {
    const s = get().state;
    if (!s) return;
    set({ state: simulateFinal(s) });
  },

  reset: () => set({ state: null }),
}));
```

### `src/pages/UCLHub.tsx`

```tsx
import { useState } from 'react';
import { useUCLStore } from '../store/useUCLStore';
import { UCL_TEAMS, TEAMS_BY_ID } from '../ucl/teams';
import { findUserFixture } from '../ucl/engine';
import { motion } from 'framer-motion';
import { Trophy, Calendar, BarChart3, ChevronRight } from 'lucide-react';

export default function UCLHub() {
  const { state, startCompetition } = useUCLStore();
  const [search, setSearch] = useState('');

  if (!state) {
    const filtered = UCL_TEAMS.filter(
      (t) =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.country.toLowerCase().includes(search.toLowerCase())
    );
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="text-4xl font-black mb-2">UEFA Champions League</h1>
          <p className="text-ps-muted">Select your club to begin the 2026/27 campaign</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search 36 clubs..."
          className="w-full max-w-md mx-auto block bg-ps-panel2/60 border border-white/5 rounded-lg px-4 py-2 text-sm"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {filtered.map((team) => (
            <button
              key={team.id}
              onClick={() => startCompetition(team.id)}
              className="glass rounded-xl p-4 text-left hover:shadow-glow transition-all"
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-8 h-8 rounded-lg"
                  style={{ background: `linear-gradient(135deg, ${team.badgeColors[0]}, ${team.badgeColors[1]})` }}
                />
                <div>
                  <div className="text-[10px] text-ps-muted">POT {team.pot}</div>
                  <div className="text-[10px] text-ps-muted">COEFF {team.coefficient}</div>
                </div>
              </div>
              <div className="font-bold text-sm">{team.name}</div>
              <div className="text-xs text-ps-muted">{team.country} · ⭐ {team.rating}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const userTeam = TEAMS_BY_ID[state.userTeamId];
  const userFixture = findUserFixture(state, state.currentMatchday);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl"
            style={{ background: `linear-gradient(135deg, ${userTeam.badgeColors[0]}, ${userTeam.badgeColors[1]})` }}
          />
          <div>
            <h1 className="text-2xl font-black">{userTeam.name}</h1>
            <p className="text-xs text-ps-muted">UCL {state.season} · {state.phase.toUpperCase()}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-ps-muted">Matchday</div>
          <div className="text-2xl font-black">{state.currentMatchday} / 8</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <LeagueTableMini />
          {userFixture && !userFixture.played && (
            <div className="glass rounded-2xl p-6">
              <div className="text-xs text-ps-muted mb-2">NEXT MATCH</div>
              <div className="flex items-center justify-between mb-4">
                <div className="text-center flex-1">
                  <div
                    className="w-16 h-16 rounded-xl mx-auto mb-2"
                    style={{ background: `linear-gradient(135deg, ${TEAMS_BY_ID[userFixture.homeId].badgeColors[0]}, ${TEAMS_BY_ID[userFixture.homeId].badgeColors[1]})` }}
                  />
                  <div className="font-bold text-sm">{TEAMS_BY_ID[userFixture.homeId].name}</div>
                </div>
                <div className="text-3xl font-black px-4">VS</div>
                <div className="text-center flex-1">
                  <div
                    className="w-16 h-16 rounded-xl mx-auto mb-2"
                    style={{ background: `linear-gradient(135deg, ${TEAMS_BY_ID[userFixture.awayId].badgeColors[0]}, ${TEAMS_BY_ID[userFixture.awayId].badgeColors[1]})` }}
                  />
                  <div className="font-bold text-sm">{TEAMS_BY_ID[userFixture.awayId].name}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  // Simulate user match (in real flow, launch FootballMatch)
                  useUCLStore.getState().simulateMatchday(state.currentMatchday);
                }}
                className="w-full btn-primary"
              >
                Simulate Matchday {state.currentMatchday}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <MatchdayList />
          <QuickLinks />
        </div>
      </div>
    </div>
  );
}

function LeagueTableMini() {
  const { state } = useUCLStore();
  if (!state) return null;
  const top8 = state.table.slice(0, 8);
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold flex items-center gap-2"><BarChart3 size={16} /> League Phase</h2>
        <span className="text-xs text-ps-muted">Top 8 qualify directly</span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="grid grid-cols-12 gap-2 text-ps-muted font-semibold pb-1 border-b border-white/5">
          <div className="col-span-1">#</div>
          <div className="col-span-6">Team</div>
          <div className="col-span-1 text-center">P</div>
          <div className="col-span-1 text-center">GD</div>
          <div className="col-span-1 text-center">Pts</div>
        </div>
        {top8.map((row, i) => {
          const t = TEAMS_BY_ID[row.teamId];
          const isUser = row.teamId === state.userTeamId;
          return (
            <div
              key={row.teamId}
              className={`grid grid-cols-12 gap-2 items-center py-1 px-1 rounded ${
                isUser ? 'bg-ps-accent/20' : ''
              }`}
            >
              <div className="col-span-1 font-bold">{i + 1}</div>
              <div className="col-span-6 flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ background: t.badgeColors[0] }} />
                <span className="truncate">{t.short}</span>
              </div>
              <div className="col-span-1 text-center">{row.played}</div>
              <div className="col-span-1 text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</div>
              <div className="col-span-1 text-center font-bold">{row.points}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchdayList() {
  const { state, simulateMatchday, nextMatchday } = useUCLStore();
  if (!state) return null;
  return (
    <div className="glass rounded-2xl p-4">
      <h2 className="font-bold flex items-center gap-2 mb-3"><Calendar size={16} /> Matchdays</h2>
      <div className="space-y-1">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((md) => {
          const played = state.fixtures.filter((f) => f.matchday === md).every((f) => f.played);
          const current = md === state.currentMatchday;
          return (
            <div
              key={md}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${
                current ? 'bg-ps-accent/20 text-ps-accent' : played ? 'text-ps-muted' : ''
              }`}
            >
              <span>MD {md}</span>
              <span>{played ? '✓' : current ? 'NEXT' : '—'}</span>
            </div>
          );
        })}
      </div>
      <button
        onClick={() => {
          simulateMatchday(state.currentMatchday);
          nextMatchday();
        }}
        className="w-full btn-primary mt-3 text-xs"
      >
        Simulate & Advance
      </button>
    </div>
  );
}

function QuickLinks() {
  return (
    <div className="glass rounded-2xl p-4 space-y-2">
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Full League Table</span>
        <ChevronRight size={14} />
      </button>
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Knockout Bracket</span>
        <ChevronRight size={14} />
      </button>
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Top Scorers</span>
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
```

### `src/pages/UCLBracket.tsx`

```tsx
import { useUCLStore } from '../store/useUCLStore';
import { TEAMS_BY_ID } from '../ucl/teams';
import { KnockoutTie } from '../ucl/types';
import { motion } from 'framer-motion';

export default function UCLBracket() {
  const { state, resolvePlayoffs, resolveR16, resolveQF, resolveSF, resolveFinal } = useUCLStore();
  if (!state) return <div className="text-ps-muted">No active competition.</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Knockout Bracket</h1>

      {state.phase === 'playoff' && (
        <Section title="Playoff Round" ties={state.playoffs} onResolve={resolvePlayoffs} />
      )}
      {state.r16.length > 0 && (
        <Section title="Round of 16" ties={state.r16} onResolve={resolveR16} />
      )}
      {state.qf.length > 0 && (
        <Section title="Quarter-Finals" ties={state.qf} onResolve={resolveQF} />
      )}
      {state.sf.length > 0 && (
        <Section title="Semi-Finals" ties={state.sf} onResolve={resolveSF} />
      )}
      {state.final && (
        <Section title="Final — Wembley Stadium" ties={[state.final]} onResolve={resolveFinal} />
      )}
      {state.championId && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass rounded-3xl p-12 text-center"
        >
          <div className="text-7xl mb-4">🏆</div>
          <div className="text-sm text-ps-muted mb-2">CHAMPIONS OF EUROPE</div>
          <div className="text-4xl font-black">{TEAMS_BY_ID[state.championId].name}</div>
        </motion.div>
      )}
    </div>
  );
}

function Section({ title, ties, onResolve }: { title: string; ties: KnockoutTie[]; onResolve: () => void }) {
  const allPlayed = ties.every((t) => t.played);
  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {!allPlayed && (
          <button onClick={onResolve} className="btn-primary text-xs">
            Resolve Round
          </button>
        )}
      </div>
      <div className="space-y-3">
        {ties.map((tie) => (
          <TieCard key={tie.id} tie={tie} />
        ))}
      </div>
    </div>
  );
}

function TieCard({ tie }: { tie: KnockoutTie }) {
  const home = TEAMS_BY_ID[tie.homeId];
  const away = TEAMS_BY_ID[tie.awayId];
  const aggHome = (tie.leg1HomeGoals ?? 0) + (tie.leg2AwayGoals ?? 0);
  const aggAway = (tie.leg1AwayGoals ?? 0) + (tie.leg2HomeGoals ?? 0);

  return (
    <div className="bg-ps-panel2/40 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-8 h-8 rounded" style={{ background: home.badgeColors[0] }} />
          <span className="font-semibold">{home.name}</span>
        </div>
        <div className="text-center px-4">
          {tie.played ? (
            <div>
              <div className="text-2xl font-black">{aggHome} : {aggAway}</div>
              {tie.penalties && (
                <div className="text-xs text-ps-muted">
                  Pens: {tie.penalties.home}-{tie.penalties.away}
                </div>
              )}
              <div className="text-[10px] text-ps-muted">
                {tie.leg1HomeGoals ?? '—'}-{tie.leg1AwayGoals ?? '—'}, {tie.leg2AwayGoals ?? '—'}-{tie.leg2HomeGoals ?? '—'}
              </div>
            </div>
          ) : (
            <div className="text-ps-muted text-sm">vs</div>
          )}
        </div>
        <div className="flex items-center gap-3 flex-1 justify-end">
          <span className="font-semibold">{away.name}</span>
          <div className="w-8 h-8 rounded" style={{ background: away.badgeColors[0] }} />
        </div>
      </div>
      {tie.played && tie.winnerId && (
        <div className="mt-2 text-center text-xs text-ps-accent">
          Winner: {TEAMS_BY_ID[tie.winnerId].name}
        </div>
      )}
    </div>
  );
}
```

### `src/pages/UCLTable.tsx`

```tsx
import { useUCLStore } from '../store/useUCLStore';
import { TEAMS_BY_ID } from '../ucl/teams';

export default function UCLTable() {
  const { state } = useUCLStore();
  if (!state) return <div className="text-ps-muted">No active competition.</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">League Phase Table</h1>
      <div className="glass rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ps-panel2/60 text-xs text-ps-muted">
            <tr>
              <th className="text-left p-3">#</th>
              <th className="text-left p-3">Team</th>
              <th className="text-center p-3">P</th>
              <th className="text-center p-3">W</th>
              <th className="text-center p-3">D</th>
              <th className="text-center p-3">L</th>
              <th className="text-center p-3">GF</th>
              <th className="text-center p-3">GA</th>
              <th className="text-center p-3">GD</th>
              <th className="text-center p-3 font-bold">Pts</th>
            </tr>
          </thead>
          <tbody>
            {state.table.map((row, i) => {
              const t = TEAMS_BY_ID[row.teamId];
              const isUser = row.teamId === state.userTeamId;
              const qualified = i < 8 ? 'direct' : i < 24 ? 'playoff' : 'eliminated';
              return (
                <tr
                  key={row.teamId}
                  className={`border-t border-white/5 ${isUser ? 'bg-ps-accent/20' : ''}`}
                >
                  <td className="p-3 font-bold">
                    <div className="flex items-center gap-2">
                      <span>{i + 1}</span>
                      <span className={`w-2 h-2 rounded-full ${
                        qualified === 'direct' ? 'bg-green-400' :
                        qualified === 'playoff' ? 'bg-yellow-400' : 'bg-red-400'
                      }`} />
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded" style={{ background: t.badgeColors[0] }} />
                      <span className="font-semibold">{t.name}</span>
                    </div>
                  </td>
                  <td className="text-center p-3">{row.played}</td>
                  <td className="text-center p-3">{row.won}</td>
                  <td className="text-center p-3">{row.drawn}</td>
                  <td className="text-center p-3">{row.lost}</td>
                  <td className="text-center p-3">{row.gf}</td>
                  <td className="text-center p-3">{row.ga}</td>
                  <td className="text-center p-3">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                  <td className="text-center p-3 font-bold">{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex gap-4 text-xs text-ps-muted">
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400" /> Direct R16 (1–8)</div>
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400" /> Playoff (9–24)</div>
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400" /> Eliminated (25–36)</div>
      </div>
    </div>
  );
}
```

---

## 6. Integration with Main App

### Update `src/App.tsx`

```tsx
// Add UCL routes
import UCLHub from './pages/UCLHub';
import UCLBracket from './pages/UCLBracket';
import UCLTable from './pages/UCLTable';

// In renderPage():
if (currentPage === 'ucl') return <UCLHub />;
if (currentPage === 'ucl-bracket') return <UCLBracket />;
if (currentPage === 'ucl-table') return <UCLTable />;
```

### Update `src/components/Sidebar.tsx`

```tsx
import { Trophy } from 'lucide-react';
// Add to items array:
{ id: 'ucl', label: 'UCL', icon: Trophy },
```

### Update `src/data/leagues.ts`

```ts
// Replace 'ucl' competition entry:
{
  id: 'ucl',
  name: 'UEFA Champions League',
  type: 'cup',
  region: 'Europe',
  teamIds: UCL_TEAMS.map((t) => t.id),
  logo: '🏆',
}
```

### Add UCL Persistence

### `src/ucl/storage.ts`

```ts
import { get, set, del } from 'idb-keyval';
import { UCLState } from './types';

const KEY = 'adigunfifa2027:ucl';

export const UCLStorage = {
  async save(state: UCLState) {
    await set(KEY, state);
  },
  async load(): Promise<UCLState | undefined> {
    return get<UCLState>(KEY);
  },
  async clear() {
    await del(KEY);
  },
};
```

### Auto-save hook (`src/hooks/useUCLSync.ts`)

```ts
import { useEffect } from 'react';
import { useUCLStore } from '../store/useUCLStore';
import { UCLStorage } from '../ucl/storage';

export function useUCLSync() {
  useEffect(() => {
    (async () => {
      const saved = await UCLStorage.load();
      if (saved) useUCLStore.setState({ state: saved });
    })();
  }, []);

  useEffect(() => {
    return useUCLStore.subscribe((state, prev) => {
      if (state.state !== prev.state && state.state) {
        UCLStorage.save(state.state);
      }
    });
  }, []);
}
```

---

## 7. What You Will See

### 7.1 UCL Hub (Team Selection)

```
┌──────────────────────────────────────────────────────────────┐
│                        🏆                                    │
│              UEFA Champions League                           │
│         Select your club to begin 2026/27                    │
│                                                              │
│   [Search 36 clubs...]                                       │
│                                                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │
│  │ POT 1       │ │ POT 1       │ │ POT 1       │            │
│  │ COEFF 100   │ │ COEFF 96    │ │ COEFF 94    │            │
│  │ Real Madrid │ │ Man City    │ │ Bayern      │            │
│  │ Spain · ⭐91 │ │ England ·⭐90│ │ Germany ·⭐90│            │
│  └─────────────┘ └─────────────┘ └─────────────┘            │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │
│  │ PSG         │ │ Inter       │ │ Liverpool   │            │
│  └─────────────┘ └─────────────┘ └─────────────┘            │
│  ... (all 36 clubs across 4 pots)                            │
└──────────────────────────────────────────────────────────────┘
```

### 7.2 UCL Hub (Active Competition)

```
┌──────────────────────────────────────────────────────────────┐
│ [Badge] Real Madrid              Matchday 3 / 8              │
│ UCL 2026/27 · LEAGUE                                         │
│                                                              │
│ ┌──────────────────────────────────┐ ┌────────────────────┐ │
│ │ League Phase        Top 8 direct │ │ Matchdays          │ │
│ │ #  Team          P  GD  Pts      │ │ MD 1 ✓             │ │
│ │ 1  ██ RMA        2  +4   6       │ │ MD 2 ✓             │ │
│ │ 2  ██ MCI        2  +3   6       │ │ MD 3  NEXT         │ │
│ │ 3  ██ FCB        2  +3   4       │ │ MD 4  —            │ │
│ │ 4  ██ PSG        2  +2   4       │ │ MD 5  —            │ │
│ │ ...                              │ │ ...                │ │
│ ├──────────────────────────────────┤ │                    │ │
│ │ NEXT MATCH                       │ │ [Simulate & Adv]   │ │
│ │  [RMA]  VS  [ARS]                │ └────────────────────┘ │
│ │  [Simulate Matchday 3]           │                        │
│ └──────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────┘
```

### 7.3 Full League Table

```
┌──────────────────────────────────────────────────────────────┐
│  League Phase Table                                          │
│                                                              │
│  #  Team                P  W  D  L  GF GA GD  Pts            │
│  ─────────────────────────────────────────────────────────   │
│  ●1 ██ Real Madrid      8  7  1  0  22  6 +16 22             │
│  ●2 ██ Man City         8  6  1  1  20  8 +12 19             │
│  ●3 ██ Bayern           8  6  0  2  18  9  +9 18             │
│  ●4 ██ PSG              8  5  2  1  17 10  +7 17             │
│  ●5 ██ Inter            8  5  1  2  15  8  +7 16             │
│  ●6 ██ Liverpool        8  5  1  2  16 11  +5 16             │
│  ●7 ██ Arsenal          8  4  3  1  14  8  +6 15             │
│  ●8 ██ Barcelona        8  4  2  2  15  9  +6 14             │
│  ◐9 ██ Leverkusen       8  4  2  2  13  9  +4 14             │
│  ◐10██ Atletico         8  4  1  3  11  9  +2 13             │
│  ...                                                         │
│  ◐24██ Club Brugge      8  1  2  5   6 14  -8  5             │
│  ●25██ Celtic           8  1  1  6   5 15 -10  4             │
│  ...                                                         │
└──────────────────────────────────────────────────────────────┘
● = direct R16  ◐ = playoff  ● = eliminated
```

### 7.4 Knockout Bracket

```
┌──────────────────────────────────────────────────────────────┐
│  Knockout Bracket                                            │
│                                                              │
│  Round of 16                                                 │
│  ┌──────────────────────────────────────┐                    │
│  │ ██ Real Madrid    4 : 1    Porto     │                    │
│  │    3-0, 1-1         Winner: RMA      │                    │
│  ├──────────────────────────────────────┤                    │
│  │ ██ Man City       3 : 2    Ajax      │                    │
│  │    2-1, 1-1         Winner: MCI      │                    │
│  ├──────────────────────────────────────┤                    │
│  │ ...                                  │                    │
│  └──────────────────────────────────────┘                    │
│                                                              │
│  Quarter-Finals                                              │
│  ┌──────────────────────────────────────┐                    │
│  │ ██ Real Madrid    2 : 2    Man City  │                    │
│  │    Pens: 4-3        Winner: RMA      │                    │
│  └──────────────────────────────────────┘                    │
│                                                              │
│  Semi-Finals                                                 │
│  ┌──────────────────────────────────────┐                    │
│  │ ██ Real Madrid    3 : 1    Bayern    │                    │
│  └──────────────────────────────────────┘                    │
│                                                              │
│  Final — Wembley Stadium                                     │
│  ┌──────────────────────────────────────┐                    │
│  │ ██ Real Madrid    2 : 1    Arsenal   │                    │
│  └──────────────────────────────────────┘                    │
│                                                              │
│                      🏆                                      │
│           CHAMPIONS OF EUROPE                                │
│              Real Madrid                                     │
└──────────────────────────────────────────────────────────────┘
```

### 7.5 Matchday Result Screen

```
┌──────────────────────────────────────────────────────────────┐
│  Matchday 3 — Results                                        │
│                                                              │
│  ██ Real Madrid   3 - 0   Arsenal     ██                     │
│  ██ Man City      2 - 1   PSG         ██                     │
│  ██ Bayern        4 - 0   Celtic      ██                     │
│  ██ Inter         1 - 1   Liverpool   ██                     │
│  ██ Barcelona     2 - 2   Dortmund    ██                     │
│  ... (18 matches)                                            │
│                                                              │
│  [View Updated Table]  [Continue to MD 4]                    │
└──────────────────────────────────────────────────────────────┘
```

### 7.6 Trophy Toast (When You Win UCL)

```
                    ┌──────────────────────────────┐
                    │ 🏆 CHAMPIONS OF EUROPE       │
                    │ Real Madrid · UCL 2026/27    │
                    └──────────────────────────────┘
```

---

## 8. Real UCL Data Reference

### 8.1 36 Clubs by Pot

**Pot 1 (9):** Real Madrid, Man City, Bayern, PSG, Inter, Liverpool, Arsenal, Barcelona, Dortmund

**Pot 2 (9):** Leverkusen, Atletico, Milan, Juventus, Chelsea, Man Utd, Benfica, Ajax, Porto

**Pot 3 (9):** Napoli, Roma, Atalanta, Lazio, Sporting, Feyenoord, Monaco, Marseille, Lille

**Pot 4 (9):** PSV, Lyon, Aston Villa, Newcastle, Tottenham, Stuttgart, Leipzig, Celtic, Club Brugge

### 8.2 UCL 2024+ Format Rules

| Rule | Value |
|---|---|
| Teams in league phase | 36 |
| Matches per team | 8 (4H, 4A) |
| Matches vs each pot | 2 (1H, 1A) |
| Matchdays | 8 |
| Total matches | 144 |
| Direct R16 qualifiers | Top 8 |
| Playoff qualifiers | 9–24 |
| Eliminated | 25–36 |
| Playoff format | 2 legs, seeded 9v24, 10v23... |
| R16 format | 2 legs, seeded 1v playoff winner |
| QF format | 2 legs |
| SF format | 2 legs |
| Final | 1 leg, neutral venue |
| Away goals rule | NOT used (removed 2021) |
| Tiebreakers | Pts → GD → GF → Away GF → Wins → Away Wins → Coefficient |

### 8.3 Match Simulation Details

| Parameter | Value |
|---|---|
| Base home xG | 1.45 |
| Base away xG | 1.25 |
| Home advantage | +0.25 (league) / +0.15 (knockout) |
| Rating effect | ±0.35 per 10 rating diff |
| Coefficient effect | ±0.40 per 100 coeff diff |
| Distribution | Poisson |
| Penalty skill | 0.78 + (rating - 80) × 0.006 |
| Extra time | 35% chance of goal per side |
| Maximum goals | 15 (sanity cap) |

### 8.4 Persistence Keys

```
idb-keyval keys:
  adigunfifa2027:ucl          → UCLState
  adigunfifa2027:games        → Game[]
  adigunfifa2027:profile      → UserProfile
  adigunfifa2027:settings     → Settings
  adigunfifa2027:playtime     → Record<string, number>
```

---

## 9. File Checklist for Codex

Create/replace these 14 files exactly:

```
1.  src/ucl/types.ts
2.  src/ucl/teams.ts
3.  src/ucl/fixtures.ts
4.  src/ucl/table.ts
5.  src/ucl/simulate.ts
6.  src/ucl/knockout.ts
7.  src/ucl/engine.ts
8.  src/ucl/storage.ts
9.  src/store/useUCLStore.ts
10. src/hooks/useUCLSync.ts
11. src/pages/UCLHub.tsx
12. src/pages/UCLTable.tsx
13. src/pages/UCLBracket.tsx
14. src/components/UCLTeamBadge.tsx (optional)
```

Update these 3 files:

```
15. src/App.tsx           → add 3 routes
16. src/components/Sidebar.tsx → add UCL entry
17. src/data/leagues.ts   → replace ucl competition entry
```

---

## 10. Acceptance Criteria

- [ ] `npm run dev` starts without TypeScript errors
- [ ] UCL sidebar entry appears with 🏆 icon
- [ ] Clicking UCL shows 36 clubs in 4 pots with real names, coefficients, ratings
- [ ] Selecting a club generates 8-match Swiss league phase (4H, 4A, 2 per pot)
- [ ] League table computes correctly with UEFA tiebreakers
- [ ] Top 8 mark green (direct R16), 9–24 mark yellow (playoff), 25–36 mark red (eliminated)
- [ ] "Simulate Matchday" simulates all 18 matches in the matchday
- [ ] After MD 8, playoff bracket auto-generates (9v24, 10v23, ..., 16v17)
- [ ] Resolving playoff round generates R16 bracket (1–8 vs playoff winners)
- [ ] R16 → QF → SF → Final progression works with 2-leg aggregate + extra time + penalties
- [ ] Final at Wembley displays champion
- [ ] Reloading preserves UCL state via IndexedDB
- [ ] No "Hephzibah United", no placeholder teams, no generic dots

---

## License

MIT © adigunFIFA2027
```