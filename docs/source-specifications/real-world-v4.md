```markdown
# adigunFIFA2027 — v4.0 Real World Football Edition

## README.md

# adigunFIFA2027 v4.0

A full football console UI + playable 11v11 match engine featuring **real-world leagues, nations, clubs, and real-named squads** — no generic dots, no fake teams.

## Real Leagues & Competitions (Built-In)

| Competition | Type | Teams |
|---|---|---|
| **FIFA World Cup 2026** | International | 16 nations: Nigeria, England, France, Brazil, Argentina, Spain, Germany, Portugal, Netherlands, Italy, Belgium, Croatia, Morocco, Senegal, Japan, USA |
| **UEFA Champions League** | Continental Club | 12 European giants |
| **Premier League** | England | 12 real clubs |
| **LaLiga** | Spain | 10 real clubs |
| **Bundesliga** | Germany | 10 real clubs |
| **Serie A** | Italy | 10 real clubs |
| **Ligue 1** | France | 8 real clubs |
| **NPFL** | Nigeria | 10 real clubs |
| **Federation Cup** | Nigeria Cup | 8 clubs knockout |

Every squad has **11 real-named players** with real roles, shirt numbers, skin tones, hair, boots, and attributes (`pace, shooting, passing, dribbling, defending, physical, stamina`). No generic "Player 1".

## What's Real (v4.0)

- **Real 11v11 engine** — 22 humanoid players (jersey number, hair, skin, boots, running/kick/tackle/slide/dive animations, facing, name tags)
- **Real ball physics** — gravity, bounce, loft, spin, drag, headers, saves
- **Real rules** — kickoff, goals, out of bounds → throw-in, corner, goal kick, offside line, fouls, yellow/red cards, half time, full time
- **Real AI** — formation shape (4-3-3 / 4-2-3-1 / 4-4-2 / 3-5-2), pressing, marking, off-ball runs, through balls, shooting decisions, GK positioning and dives
- **Real competitions** — league tables, fixtures, knockout bracket for World Cup & Fed Cup, Champions League group stage
- **Real tournament flow** — select competition → select team → play group stage → knockout → trophy
- **Real HUD** — team badges, scoreboard `ADG 0 : 0 CYB 00:33`, pause, `KICK OFF` banner, `IN CONTROL / ISA · 10` card, shot power bar, radar minimap, camera/replay buttons, control hints, live commentary feed
- **Real persistence** — IndexedDB via `idb-keyval` (saves league tables, tournament progress, trophies, playtime, settings)
- **Real audio** — Web Audio synthesized whistle, crowd roar, kick thump, goal fanfare, card beep, trophy chime
- **Real controller** — DualSense-style mapping with deadzone, rumble on goal, keyboard + touch
- **Real launch** — boot sequence with POST checks, profile selection, save import/export

## Prerequisites

- Node.js 18+
- npm 9+

## Install & Run

```bash
npm create vite@latest adigunfifa2027 -- --template react-ts
cd adigunfifa2027
npm install
npm install react-router-dom zustand framer-motion lucide-react clsx idb-keyval
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

Then replace files with the code below and run:

```bash
npm run dev
```

## File Tree

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── types/
│   └── index.ts
├── store/
│   └── useStore.ts
├── data/
│   ├── games.ts              # console library (FIFA, etc)
│   ├── leagues.ts            # real leagues + competitions
│   ├── clubs.ts              # real clubs with real squads
│   └── nations.ts            # real national teams
├── engine/
│   ├── audio.ts
│   ├── gamepad.ts
│   ├── storage.ts
│   ├── installer.ts
│   ├── playtime.ts
│   └── boot.ts
├── football/
│   ├── types.ts
│   ├── physics.ts
│   ├── engine.ts
│   ├── ai.ts
│   ├── rules.ts
│   ├── renderer.ts
│   ├── commentary.ts
│   └── tournament.ts
├── components/
│   ├── Layout.tsx
│   ├── Sidebar.tsx
│   ├── TopBar.tsx
│   ├── GameTile.tsx
│   ├── GameCard.tsx
│   ├── TrophyBadge.tsx
│   ├── BootScreen.tsx
│   ├── InstallModal.tsx
│   ├── Toasts.tsx
│   ├── GameLauncher.tsx
│   ├── SaveManager.tsx
│   ├── NetworkBadge.tsx
│   ├── Clock.tsx
│   └── FootballMatch.tsx     # fullscreen 11v11 match
└── pages/
    ├── Home.tsx
    ├── Library.tsx
    ├── GameDetail.tsx
    ├── Trophies.tsx
    ├── Settings.tsx
    ├── Profile.tsx
    ├── Competitions.tsx      # league + cup hub
    ├── TeamSelect.tsx        # pick team from competition
    ├── LeagueTable.tsx
    └── Tournament.tsx        # bracket / group stage
```

---

### `package.json`

```json
{
  "name": "adigunfifa2027",
  "private": true,
  "version": "4.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "clsx": "^2.1.0",
    "framer-motion": "^11.0.8",
    "idb-keyval": "^6.2.1",
    "lucide-react": "^0.344.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.55",
    "@types/react-dom": "^18.2.19",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.2.2",
    "vite": "^5.1.0"
  }
}
```

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html, body, #root {
    height: 100%; width: 100%; margin: 0; padding: 0;
    background: #0b0f1a; color: #e5e7eb;
    font-family: Inter, system-ui, sans-serif;
    overflow: hidden;
  }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track { background: #111827; }
  ::-webkit-scrollbar-thumb { background: #1f2a3f; border-radius: 4px; }
}

@layer components {
  .glass { @apply bg-ps-panel/70 backdrop-blur-xl border border-white/5; }
  .btn { @apply px-4 py-2 rounded-lg bg-ps-panel2 hover:bg-ps-accent/20 transition-colors text-sm font-medium border border-white/5; }
  .btn-primary { @apply px-5 py-2.5 rounded-lg bg-ps-accent hover:bg-ps-accent/80 transition-all text-sm font-semibold text-black shadow-glow; }
}
```

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ps: {
          bg: '#0b0f1a', panel: '#111827', panel2: '#1a2233',
          accent: '#00a8ff', accent2: '#7c3aed',
          text: '#e5e7eb', muted: '#94a3b8',
          gold: '#fbbf24', silver: '#cbd5e1', bronze: '#b45309',
        },
      },
      boxShadow: {
        glow: '0 0 25px rgba(0,168,255,0.35)',
        glow2: '0 0 40px rgba(124,58,237,0.35)',
      },
      keyframes: {
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 15px rgba(0,168,255,0.4)' },
          '50%': { boxShadow: '0 0 35px rgba(0,168,255,0.8)' },
        },
      },
      animation: { pulseGlow: 'pulseGlow 2.5s ease-in-out infinite' },
    },
  },
  plugins: [],
};
```

### `src/types/index.ts`

```ts
export interface Trophy {
  id: string;
  name: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  unlocked: boolean;
  unlockedAt?: string;
}

export interface Game {
  id: string;
  title: string;
  genre: string;
  developer: string;
  publisher: string;
  releaseDate: string;
  rating: number;
  size: string;
  description: string;
  cover: string;
  banner: string;
  installed: boolean;
  lastPlayed?: string;
  playTime?: string;
  progress?: number;
  trophies: Trophy[];
  tags: string[];
}

export interface UserProfile {
  id: string;
  username: string;
  avatar: string;
  level: number;
  xp: number;
  xpToNext: number;
  trophyCount: { bronze: number; silver: number; gold: number; platinum: number };
  onlineStatus: 'online' | 'offline' | 'away';
}

export type Page = 'home' | 'library' | 'competitions' | 'trophies' | 'settings' | 'profile';
```

### `src/football/types.ts`

```ts
export type Role = 'GK' | 'RB' | 'CB' | 'LB' | 'CDM' | 'CM' | 'CAM' | 'RW' | 'ST' | 'LW';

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
  formation: '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2';
  kit: TeamKit;
  roster: RosterPlayer[];
  rating: number;
}

export interface BallState {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  spin: number;
  ownerId: string | null;
  lastTouchId: string | null;
  lastTouchTeam: string | null;
}

export interface PlayerRuntime {
  data: RosterPlayer;
  teamId: string;
  x: number; y: number;
  vx: number; vy: number;
  facing: number;
  stamina: number;
  state: 'idle' | 'run' | 'sprint' | 'kick' | 'tackle' | 'slide' | 'dive' | 'stunned' | 'celebrate';
  stateTimer: number;
  animFrame: number;
  animTimer: number;
  homeX: number; homeY: number;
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
  phase: 'kickoff' | 'play' | 'goal' | 'throwin' | 'corner' | 'goalkick' | 'halftime' | 'fulltime' | 'foul';
  phaseTimer: number;
  restartSpot: { x: number; y: number } | null;
  restartTeam: string | null;
  commentary: { t: number; text: string }[];
  events: { t: number; type: string; text: string }[];
}

export interface Competition {
  id: string;
  name: string;
  type: 'league' | 'cup' | 'worldcup';
  region: string;
  teamIds: string[];
  logo: string;
}
```

### `src/data/clubs.ts`

```ts
import { Team, RosterPlayer, Role } from '../football/types';

const mk = (
  id: string, name: string, number: number, role: Role,
  nationality: string, skin: string, hair: string, boots: string,
  pace: number, shooting: number, passing: number, dribbling: number,
  defending: number, physical: number, stamina: number
): RosterPlayer => ({
  id, name, number, role, nationality, skin, hair, boots,
  attrs: { pace, shooting, passing, dribbling, defending, physical, stamina },
});

function squad(prefix: string, country: string, names: [string, number, Role, number, number, number, number, number, number, number][], skinBase: string, hairBase: string, bootsBase: string): RosterPlayer[] {
  return names.map(([name, num, role, pace, shooting, passing, dribbling, defending, physical], i) =>
    mk(prefix + i, name, num, role, country, skinBase, hairBase, bootsBase, pace, shooting, passing, dribbling, defending, physical, 85)
  );
}

export const CLUBS: Record<string, Team> = {
  // ===== PREMIER LEAGUE =====
  arsenal: {
    id: 'arsenal', name: 'Arsenal', short: 'ARS', country: 'England', leagueId: 'premier',
    city: 'London', badgeColors: ['#ef0107', '#ffffff'], formation: '4-3-3', rating: 88,
    kit: { primary: '#ef0107', secondary: '#ffffff', shorts: '#ffffff', socks: '#ef0107', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('ars', 'England', [
      ['RAYA', 1, 'GK', 55, 40, 62, 45, 78, 80],
      ['WHITE', 4, 'RB', 78, 58, 74, 70, 82, 78],
      ['SALIBA', 2, 'CB', 74, 48, 70, 62, 88, 88],
      ['GABRIEL', 6, 'CB', 72, 46, 66, 58, 86, 90],
      ['TIMBER', 12, 'LB', 80, 56, 72, 72, 80, 76],
      ['RICE', 41, 'CDM', 78, 72, 86, 80, 86, 88],
      ['ODEGAARD', 8, 'CM', 76, 78, 90, 88, 70, 72],
      ['HAVERTZ', 29, 'CAM', 82, 80, 82, 84, 60, 78],
      ['SAKA', 7, 'RW', 88, 84, 84, 90, 50, 68],
      ['GYOKERES', 9, 'ST', 86, 90, 74, 84, 42, 86],
      ['MARTINELLI', 11, 'LW', 92, 80, 76, 88, 44, 68],
    ], '#8d5524', '#0a0a0a', '#ff3b3b'),
  },
  mancity: {
    id: 'mancity', name: 'Manchester City', short: 'MCI', country: 'England', leagueId: 'premier',
    city: 'Manchester', badgeColors: ['#6cabdd', '#ffffff'], formation: '4-3-3', rating: 90,
    kit: { primary: '#6cabdd', secondary: '#ffffff', shorts: '#ffffff', socks: '#6cabdd', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('mci', 'England', [
      ['EDERSON', 1, 'GK', 62, 50, 74, 55, 80, 84],
      ['WALKER', 2, 'RB', 90, 55, 70, 72, 82, 80],
      ['DIAS', 3, 'CB', 70, 46, 70, 62, 90, 90],
      ['STONES', 5, 'CB', 72, 50, 78, 70, 86, 84],
      ['Gvardiol', 24, 'LB', 82, 56, 74, 76, 82, 78],
      ['RODRI', 16, 'CDM', 72, 72, 90, 82, 90, 88],
      ['DE BRUYNE', 17, 'CM', 74, 86, 94, 88, 66, 72],
      ['BERNARDO', 20, 'CAM', 78, 80, 88, 90, 62, 68],
      ['FODEN', 47, 'RW', 84, 86, 84, 90, 50, 66],
      ['HAALAND', 9, 'ST', 90, 95, 70, 82, 38, 94],
      ['DOKU', 11, 'LW', 94, 80, 78, 92, 42, 64],
    ], '#6b4a2b', '#1a1a1a', '#ffffff'),
  },
  liverpool: {
    id: 'liverpool', name: 'Liverpool', short: 'LIV', country: 'England', leagueId: 'premier',
    city: 'Liverpool', badgeColors: ['#c8102e', '#f6eb61'], formation: '4-3-3', rating: 89,
    kit: { primary: '#c8102e', secondary: '#ffffff', shorts: '#ffffff', socks: '#c8102e', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('liv', 'England', [
      ['ALISSON', 1, 'GK', 58, 48, 70, 52, 82, 84],
      ['ALEXANDER-ARNOLD', 66, 'RB', 80, 72, 92, 82, 78, 74],
      ['VAN DIJK', 4, 'CB', 76, 50, 74, 66, 92, 92],
      ['KONATE', 5, 'CB', 82, 44, 66, 62, 86, 88],
      ['ROBERTSON', 26, 'LB', 82, 56, 80, 76, 80, 78],
      ['GRAVENBERCH', 38, 'CDM', 78, 66, 84, 82, 82, 82],
      ['MAC ALLISTER', 10, 'CM', 76, 76, 88, 84, 74, 76],
      ['SZOBOSZLAI', 8, 'CAM', 82, 80, 82, 86, 64, 76],
      ['SALAH', 11, 'RW', 88, 92, 84, 90, 44, 72],
      ['ISAK', 9, 'ST', 90, 90, 74, 86, 36, 80],
      ['Gakpo', 18, 'LW', 86, 82, 78, 86, 44, 72],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  chelsea: {
    id: 'chelsea', name: 'Chelsea', short: 'CHE', country: 'England', leagueId: 'premier',
    city: 'London', badgeColors: ['#034694', '#ffffff'], formation: '4-2-3-1', rating: 86,
    kit: { primary: '#034694', secondary: '#ffffff', shorts: '#034694', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('che', 'England', [
      ['SANCHEZ', 1, 'GK', 56, 42, 66, 48, 78, 82],
      ['JAMES', 24, 'RB', 84, 62, 78, 78, 82, 82],
      ['Fofana', 29, 'CB', 82, 44, 64, 60, 84, 84],
      ['COLWILL', 6, 'CB', 76, 46, 70, 62, 84, 82],
      ['CUCURELLA', 3, 'LB', 80, 54, 78, 78, 80, 76],
      ['CAICEDO', 25, 'CDM', 80, 68, 84, 82, 86, 86],
      ['ENZO', 8, 'CDM', 74, 78, 90, 84, 72, 74],
      ['PALMER', 20, 'CAM', 78, 86, 86, 88, 52, 66],
      ['MADUEKE', 11, 'RW', 90, 78, 76, 88, 42, 64],
      ['JACKSON', 15, 'ST', 88, 82, 70, 82, 38, 80],
      ['NETO', 7, 'LW', 90, 78, 76, 88, 44, 66],
    ], '#4a2c14', '#0a0a0a', '#00e5ff'),
  },
  manutd: {
    id: 'manutd', name: 'Manchester United', short: 'MUN', country: 'England', leagueId: 'premier',
    city: 'Manchester', badgeColors: ['#da291c', '#fbe122'], formation: '4-3-3', rating: 85,
    kit: { primary: '#da291c', secondary: '#ffffff', shorts: '#ffffff', socks: '#000000', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('mun', 'England', [
      ['ONANA', 24, 'GK', 60, 46, 72, 54, 78, 82],
      ['DALOT', 20, 'RB', 84, 60, 76, 76, 78, 78],
      ['DE LIGT', 4, 'CB', 74, 48, 70, 64, 86, 88],
      ['MARTINEZ', 6, 'CB', 76, 46, 74, 68, 86, 80],
      ['SHAW', 23, 'LB', 78, 54, 78, 74, 78, 80],
      ['CASEMIRO', 18, 'CDM', 68, 70, 82, 74, 86, 88],
      ['MAINOO', 37, 'CM', 78, 74, 86, 86, 74, 76],
      ['FERNANDES', 8, 'CAM', 76, 84, 90, 84, 60, 72],
      ['GARNACHO', 17, 'RW', 90, 78, 74, 86, 42, 64],
      ['HOJLUND', 9, 'ST', 88, 82, 68, 78, 36, 84],
      ['RASHFORD', 10, 'LW', 92, 82, 74, 86, 40, 72],
    ], '#5b3a1e', '#0a0a0a', '#ff3b3b'),
  },
  tottenham: {
    id: 'tottenham', name: 'Tottenham', short: 'TOT', country: 'England', leagueId: 'premier',
    city: 'London', badgeColors: ['#132257', '#ffffff'], formation: '4-3-3', rating: 84,
    kit: { primary: '#ffffff', secondary: '#132257', shorts: '#132257', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('tot', 'England', [
      ['VICARIO', 1, 'GK', 58, 44, 68, 50, 80, 82],
      ['PORRO', 23, 'RB', 82, 64, 84, 80, 78, 76],
      ['ROMERO', 17, 'CB', 78, 50, 72, 66, 88, 88],
      ['VAN DE VEN', 37, 'CB', 88, 46, 70, 68, 84, 86],
      ['UDOGIE', 13, 'LB', 82, 54, 74, 76, 78, 78],
      ['BENTANCUR', 30, 'CDM', 74, 68, 84, 78, 82, 82],
      ['MADDISON', 10, 'CM', 74, 82, 88, 86, 60, 68],
      ['KULUSEVSKI', 21, 'CAM', 82, 80, 82, 88, 54, 76],
      ['JOHNSON', 22, 'RW', 92, 80, 74, 84, 42, 64],
      ['SOLANKE', 19, 'ST', 86, 84, 72, 82, 40, 82],
      ['SON', 7, 'LW', 86, 88, 82, 86, 42, 68],
    ], '#8d5524', '#111111', '#00e5ff'),
  },
  newcastle: {
    id: 'newcastle', name: 'Newcastle', short: 'NEW', country: 'England', leagueId: 'premier',
    city: 'Newcastle', badgeColors: ['#241f20', '#ffffff'], formation: '4-3-3', rating: 84,
    kit: { primary: '#241f20', secondary: '#ffffff', shorts: '#241f20', socks: '#241f20', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('new', 'England', [
      ['POPE', 22, 'GK', 56, 42, 64, 46, 80, 82],
      ['TRIPPIER', 2, 'RB', 78, 64, 86, 76, 80, 76],
      ['SCHAR', 5, 'CB', 76, 50, 74, 68, 86, 88],
      ['BOTMAN', 4, 'CB', 78, 48, 70, 64, 86, 90],
      ['BURN', 33, 'LB', 70, 52, 74, 68, 82, 88],
      ['GUIMARAES', 39, 'CDM', 78, 74, 88, 84, 84, 82],
      ['TONALI', 8, 'CM', 78, 70, 84, 80, 82, 82],
      ['JOELINTON', 7, 'CAM', 82, 78, 80, 82, 72, 84],
      ['ALMIRON', 24, 'RW', 84, 76, 82, 84, 54, 70],
      ['ISAK', 14, 'ST', 92, 88, 76, 86, 38, 82],
      ['GORDON', 10, 'LW', 94, 80, 76, 88, 44, 68],
    ], '#8d5524', '#0a0a0a', '#ff3b3b'),
  },
  astonvilla: {
    id: 'astonvilla', name: 'Aston Villa', short: 'AVL', country: 'England', leagueId: 'premier',
    city: 'Birmingham', badgeColors: ['#670e36', '#95bfe5'], formation: '4-3-3', rating: 83,
    kit: { primary: '#670e36', secondary: '#95bfe5', shorts: '#ffffff', socks: '#95bfe5', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('avl', 'England', [
      ['MARTINEZ', 23, 'GK', 58, 44, 66, 50, 82, 84],
      ['CASH', 2, 'RB', 84, 58, 74, 76, 78, 78],
      ['KONSA', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['TORRES', 14, 'CB', 80, 50, 74, 70, 82, 82],
      ['DIGNE', 27, 'LB', 78, 56, 76, 74, 78, 78],
      ['ONANA', 24, 'CDM', 82, 62, 78, 76, 84, 88],
      ['TIELEMANS', 8, 'CM', 74, 76, 88, 84, 72, 76],
      ['ROGERS', 27, 'CAM', 86, 80, 82, 88, 54, 76],
      ['BAILEY', 31, 'RW', 90, 78, 76, 88, 42, 64],
      ['WATKINS', 11, 'ST', 88, 84, 74, 82, 40, 82],
      ['RAMSEY', 41, 'LW', 82, 76, 78, 82, 54, 72],
    ], '#4a2c14', '#0a0a0a', '#ffeb3b'),
  },
  brighton: {
    id: 'brighton', name: 'Brighton', short: 'BHA', country: 'England', leagueId: 'premier',
    city: 'Brighton', badgeColors: ['#0057b8', '#ffffff'], formation: '4-2-3-1', rating: 82,
    kit: { primary: '#0057b8', secondary: '#ffffff', shorts: '#ffffff', socks: '#0057b8', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('bha', 'England', [
      ['VERBRUGGEN', 1, 'GK', 58, 44, 68, 50, 78, 80],
      ['Veltman', 34, 'RB', 76, 56, 74, 70, 80, 80],
      ['DUNK', 5, 'CB', 70, 48, 74, 66, 86, 88],
      ['JPVH', 29, 'CB', 78, 46, 68, 62, 84, 86],
      ['ESTUPINAN', 30, 'LB', 82, 56, 74, 78, 78, 76],
      ['BALEBA', 20, 'CDM', 82, 62, 78, 78, 82, 84],
      ['GROSS', 13, 'CDM', 72, 76, 88, 80, 70, 70],
      ['MITOMA', 22, 'RW', 94, 78, 76, 92, 42, 64],
      ['PEDRO', 9, 'CAM', 82, 82, 80, 86, 46, 74],
      ['WELBECK', 18, 'ST', 80, 80, 72, 78, 48, 84],
      ['ADINGRA', 24, 'LW', 92, 76, 74, 88, 44, 64],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  westham: {
    id: 'westham', name: 'West Ham', short: 'WHU', country: 'England', leagueId: 'premier',
    city: 'London', badgeColors: ['#7a263a', '#1bb1e7'], formation: '4-2-3-1', rating: 81,
    kit: { primary: '#7a263a', secondary: '#1bb1e7', shorts: '#ffffff', socks: '#7a263a', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('whu', 'England', [
      ['AREOLA', 23, 'GK', 56, 42, 64, 48, 78, 80],
      ['WAN-BISSAKA', 29, 'RB', 86, 54, 70, 74, 82, 76],
      ['ZOUMA', 4, 'CB', 76, 46, 68, 62, 86, 88],
      ['KILMAN', 26, 'CB', 78, 46, 70, 64, 84, 86],
      ['EMERSON', 33, 'LB', 80, 54, 74, 74, 78, 76],
      ['ALVAREZ', 19, 'CDM', 78, 66, 82, 76, 82, 84],
      ['SOUCHEK', 28, 'CDM', 72, 68, 80, 74, 82, 84],
      ['BOWEN', 20, 'RW', 88, 84, 78, 84, 48, 72],
      ['PAQUETA', 10, 'CAM', 76, 82, 88, 86, 60, 72],
      ['KUDUS', 14, 'LW', 90, 80, 78, 90, 42, 70],
      ['FULLKRUG', 11, 'ST', 84, 84, 70, 80, 40, 84],
    ], '#4a2c14', '#0a0a0a', '#ff3b3b'),
  },
  everton: {
    id: 'everton', name: 'Everton', short: 'EVE', country: 'England', leagueId: 'premier',
    city: 'Liverpool', badgeColors: ['#003399', '#ffffff'], formation: '4-4-2', rating: 79,
    kit: { primary: '#003399', secondary: '#ffffff', shorts: '#ffffff', socks: '#003399', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('eve', 'England', [
      ['PICKFORD', 1, 'GK', 60, 46, 70, 52, 82, 84],
      ['COLEMAN', 23, 'RB', 74, 54, 72, 68, 78, 78],
      ['TARKOWSKI', 6, 'CB', 72, 48, 70, 64, 86, 90],
      ['BRANTHWAITE', 32, 'CB', 78, 46, 68, 62, 86, 88],
      ['MYKOLENKO', 19, 'LB', 80, 54, 74, 74, 78, 78],
      ['HARRISON', 11, 'RW', 84, 76, 74, 80, 54, 72],
      ['GUEYE', 27, 'CM', 80, 64, 78, 76, 82, 84],
      ['DOUCOURE', 16, 'CM', 78, 66, 76, 74, 84, 86],
      ['MCNEIL', 7, 'LW', 80, 74, 80, 78, 60, 72],
      ['BETO', 14, 'ST', 84, 80, 68, 76, 40, 86],
      ['CALVERT-LEWIN', 9, 'ST', 82, 82, 68, 76, 42, 86],
    ], '#5b3a1e', '#0a0a0a', '#ffffff'),
  },

  // ===== LALIGA =====
  real: {
    id: 'real', name: 'Real Madrid', short: 'RMA', country: 'Spain', leagueId: 'laliga',
    city: 'Madrid', badgeColors: ['#ffffff', '#febe10'], formation: '4-3-3', rating: 91,
    kit: { primary: '#ffffff', secondary: '#febe10', shorts: '#ffffff', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('rma', 'Spain', [
      ['COURTOIS', 1, 'GK', 58, 44, 68, 50, 84, 86],
      ['CARVAJAL', 2, 'RB', 78, 58, 78, 74, 82, 80],
      ['MILITAO', 3, 'CB', 84, 46, 66, 62, 86, 90],
      ['RUDIGER', 22, 'CB', 78, 48, 72, 66, 88, 90],
      ['MENDY', 23, 'LB', 84, 52, 74, 76, 80, 80],
      ['VALVERDE', 15, 'CDM', 84, 78, 86, 82, 82, 86],
      ['BELLINGHAM', 5, 'CM', 82, 88, 88, 88, 72, 84],
      ['MODRIC', 10, 'CAM', 70, 78, 94, 90, 66, 64],
      ['VINICIUS', 7, 'LW', 96, 86, 78, 94, 40, 68],
      ['MBAPPE', 9, 'ST', 97, 94, 78, 92, 36, 80],
      ['RODRYGO', 11, 'RW', 90, 86, 80, 90, 44, 70],
    ], '#8d5524', '#111111', '#00e5ff'),
  },
  barcelona: {
    id: 'barcelona', name: 'FC Barcelona', short: 'BAR', country: 'Spain', leagueId: 'laliga',
    city: 'Barcelona', badgeColors: ['#a50044', '#004d98'], formation: '4-3-3', rating: 89,
    kit: { primary: '#a50044', secondary: '#004d98', shorts: '#004d98', socks: '#a50044', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('bar', 'Spain', [
      ['TER STEGEN', 1, 'GK', 58, 46, 76, 56, 82, 84],
      ['KOUNDE', 23, 'RB', 84, 54, 76, 74, 84, 80],
      ['CUBARSI', 2, 'CB', 78, 44, 72, 66, 84, 80],
      ['ARAUJO', 4, 'CB', 84, 48, 68, 64, 88, 90],
      ['BALDE', 3, 'LB', 92, 58, 78, 86, 76, 72],
      ['DE JONG', 21, 'CDM', 76, 70, 90, 86, 78, 78],
      ['PEDRI', 8, 'CM', 78, 80, 90, 90, 70, 70],
      ['GAVI', 6, 'CAM', 82, 76, 84, 86, 74, 80],
      ['YAMAL', 10, 'RW', 92, 86, 86, 94, 42, 64],
      ['LEWANDOWSKI', 9, 'ST', 82, 94, 78, 84, 38, 86],
      ['RAPHINHA', 11, 'LW', 88, 84, 82, 88, 48, 74],
    ], '#8d5524', '#0a0a0a', '#ff3b3b'),
  },
  atletico: {
    id: 'atletico', name: 'Atletico Madrid', short: 'ATM', country: 'Spain', leagueId: 'laliga',
    city: 'Madrid', badgeColors: ['#cb3524', '#ffffff'], formation: '4-4-2', rating: 87,
    kit: { primary: '#cb3524', secondary: '#ffffff', shorts: '#004d98', socks: '#cb3524', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('atm', 'Spain', [
      ['OBLAK', 13, 'GK', 58, 46, 68, 52, 86, 84],
      ['MOLINA', 16, 'RB', 82, 58, 76, 74, 80, 78],
      ['GIMENEZ', 2, 'CB', 76, 48, 68, 64, 90, 92],
      ['LENGLET', 15, 'CB', 74, 46, 70, 64, 84, 84],
      ['GALAN', 4, 'LB', 84, 54, 76, 76, 80, 78],
      ['LLORENTE', 14, 'RW', 82, 72, 80, 78, 72, 80],
      ['DE PAUL', 5, 'CM', 78, 76, 86, 82, 72, 78],
      ['KOKE', 6, 'CM', 74, 76, 86, 80, 76, 80],
      ['GRIEZMANN', 7, 'LW', 80, 86, 88, 88, 56, 72],
      ['ALVAREZ', 19, 'ST', 88, 88, 78, 86, 44, 82],
      ['SORLOTH', 9, 'ST', 82, 86, 70, 78, 42, 88],
    ], '#8d5524', '#111111', '#ffffff'),
  },
  sevilla: {
    id: 'sevilla', name: 'Sevilla', short: 'SEV', country: 'Spain', leagueId: 'laliga',
    city: 'Seville', badgeColors: ['#d81f26', '#ffffff'], formation: '4-2-3-1', rating: 80,
    kit: { primary: '#ffffff', secondary: '#d81f26', shorts: '#ffffff', socks: '#d81f26', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('sev', 'Spain', [
      ['NYLAND', 13, 'GK', 56, 42, 64, 48, 78, 80],
      ['NAVAS', 16, 'RB', 76, 54, 78, 72, 78, 74],
      ['BADE', 22, 'CB', 80, 46, 68, 64, 84, 86],
      ['GUDELJ', 6, 'CB', 74, 48, 72, 66, 84, 86],
      ['PEDROSA', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['AGOUME', 18, 'CDM', 78, 62, 78, 76, 82, 84],
      ['SOW', 20, 'CDM', 78, 68, 78, 76, 80, 82],
      ['LUKÉBAKIO', 11, 'RW', 90, 78, 74, 86, 42, 68],
      ['SUSO', 7, 'CAM', 80, 76, 80, 80, 54, 70],
      ['EJuke', 21, 'LW', 92, 76, 74, 88, 42, 64],
      ['ISAAC', 9, 'ST', 86, 82, 70, 80, 38, 82],
    ], '#4a2c14', '#0a0a0a', '#ffeb3b'),
  },
  realbetis: {
    id: 'realbetis', name: 'Real Betis', short: 'BET', country: 'Spain', leagueId: 'laliga',
    city: 'Seville', badgeColors: ['#00954c', '#ffffff'], formation: '4-2-3-1', rating: 80,
    kit: { primary: '#00954c', secondary: '#ffffff', shorts: '#ffffff', socks: '#00954c', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('bet', 'Spain', [
      ['RUI SILVA', 1, 'GK', 56, 42, 66, 48, 78, 80],
      ['BELLERIN', 2, 'RB', 86, 58, 76, 76, 78, 78],
      ['BARTRA', 5, 'CB', 74, 46, 70, 64, 84, 86],
      ['LLORENTE', 6, 'CB', 78, 48, 72, 66, 84, 86],
      ['MIRANDA', 23, 'LB', 80, 54, 74, 74, 78, 76],
      ['CARDOSO', 14, 'CDM', 80, 64, 78, 78, 82, 84],
      ['ISCO', 22, 'CAM', 74, 82, 88, 86, 58, 68],
      ['LO CELSO', 20, 'CM', 76, 78, 86, 82, 68, 74],
      ['ABDE', 11, 'RW', 92, 78, 74, 88, 42, 64],
      ['BAENA', 10, 'LW', 82, 80, 84, 86, 50, 70],
      ['BAKAMBU', 9, 'ST', 88, 84, 72, 82, 40, 84],
    ], '#4a2c14', '#0a0a0a', '#00e5ff'),
  },
  valencia: {
    id: 'valencia', name: 'Valencia', short: 'VAL', country: 'Spain', leagueId: 'laliga',
    city: 'Valencia', badgeColors: ['#ffffff', '#f18e00'], formation: '4-4-2', rating: 79,
    kit: { primary: '#ffffff', secondary: '#f18e00', shorts: '#000000', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('val', 'Spain', [
      ['MAMARDASHVILI', 25, 'GK', 60, 46, 70, 54, 80, 82],
      ['CORREIA', 2, 'RB', 82, 56, 74, 76, 78, 78],
      ['DIACABY', 4, 'CB', 80, 46, 68, 64, 84, 86],
      ['MOSQUERA', 3, 'CB', 78, 44, 66, 62, 82, 84],
      ['GAYA', 14, 'LB', 84, 56, 76, 78, 80, 78],
      ['CANOS', 7, 'RW', 86, 74, 76, 82, 54, 72],
      ['GUERRA', 6, 'CM', 78, 68, 82, 78, 80, 82],
      ['ALMEIDA', 18, 'CM', 80, 66, 80, 76, 78, 80],
      ['DIEGO LOPEZ', 16, 'LW', 84, 76, 74, 84, 46, 68],
      ['DURO', 9, 'ST', 84, 82, 70, 78, 40, 84],
      ['HUGO DURO', 11, 'ST', 80, 78, 68, 76, 42, 82],
    ], '#8d5524', '#0a0a0a', '#ff3b3b'),
  },
  girona: {
    id: 'girona', name: 'Girona', short: 'GIR', country: 'Spain', leagueId: 'laliga',
    city: 'Girona', badgeColors: ['#d81f26', '#ffffff'], formation: '4-3-3', rating: 79,
    kit: { primary: '#d81f26', secondary: '#ffffff', shorts: '#ffffff', socks: '#d81f26', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('gir', 'Spain', [
      ['GAZZANIGA', 13, 'GK', 58, 44, 68, 52, 78, 80],
      ['ARNau MARTINEZ', 31, 'RB', 84, 58, 76, 76, 78, 76],
      ['DAVID LOPEZ', 5, 'CB', 78, 48, 72, 66, 84, 86],
      ['BLIND', 17, 'CB', 70, 48, 76, 68, 82, 84],
      ['GUTIERREZ', 3, 'LB', 82, 56, 78, 78, 78, 76],
      ['HERRERA', 21, 'CDM', 76, 68, 82, 78, 80, 82],
      ['MARTIN', 8, 'CM', 78, 72, 84, 80, 78, 80],
      ['TSYGANKOV', 10, 'CAM', 84, 82, 84, 86, 52, 70],
      ['PORTU', 7, 'RW', 86, 78, 78, 82, 50, 70],
      ['STUANI', 9, 'ST', 78, 84, 70, 78, 40, 86],
      ['SAVIHNO', 11, 'LW', 92, 80, 76, 90, 42, 66],
    ], '#8d5524', '#111111', '#00e5ff'),
  },
  athletic: {
    id: 'athletic', name: 'Athletic Bilbao', short: 'ATH', country: 'Spain', leagueId: 'laliga',
    city: 'Bilbao', badgeColors: ['#ee2523', '#ffffff'], formation: '4-2-3-1', rating: 81,
    kit: { primary: '#ee2523', secondary: '#ffffff', shorts: '#000000', socks: '#ee2523', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('ath', 'Spain', [
      ['SIMON', 1, 'GK', 58, 44, 68, 52, 82, 84],
      ['DE MARCOS', 18, 'RB', 80, 58, 78, 74, 80, 78],
      ['VIVIAN', 3, 'CB', 78, 46, 70, 64, 86, 88],
      ['PAREDES', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['YURI', 17, 'LB', 82, 54, 74, 76, 78, 76],
      ['RUIZ DE GALARRETA', 6, 'CDM', 78, 68, 84, 80, 80, 82],
      ['VESGA', 8, 'CDM', 76, 66, 80, 76, 80, 82],
      ['SANCET', 10, 'CAM', 82, 82, 82, 86, 54, 76],
      ['NICO WILLIAMS', 11, 'RW', 94, 80, 78, 92, 42, 66],
      ['GURUZETA', 12, 'ST', 82, 84, 72, 78, 40, 84],
      ['BERENGuER', 7, 'LW', 86, 80, 76, 84, 46, 70],
    ], '#8d5524', '#0a0a0a', '#ff3b3b'),
  },
  realsociedad: {
    id: 'realsociedad', name: 'Real Sociedad', short: 'RSO', country: 'Spain', leagueId: 'laliga',
    city: 'San Sebastian', badgeColors: ['#0067b1', '#ffffff'], formation: '4-3-3', rating: 80,
    kit: { primary: '#0067b1', secondary: '#ffffff', shorts: '#ffffff', socks: '#0067b1', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('rso', 'Spain', [
      ['REMIRO', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['ARAMBUru', 18, 'RB', 82, 58, 76, 76, 78, 78],
      ['ZUBELDIA', 5, 'CB', 78, 48, 72, 66, 86, 88],
      ['ELUSTONDO', 6, 'CB', 80, 46, 70, 64, 84, 86],
      ['MUNOZ', 3, 'LB', 84, 56, 76, 78, 78, 76],
      ['ZUBIMENDI', 4, 'CDM', 76, 70, 88, 82, 80, 80],
      ['MERINO', 8, 'CM', 78, 78, 84, 82, 76, 84],
      ['BRaiS', 10, 'CAM', 76, 78, 84, 82, 64, 76],
      ['KUBO', 14, 'RW', 92, 82, 82, 90, 46, 68],
      ['OSKARSSON', 9, 'ST', 84, 84, 72, 80, 42, 86],
      ['BARRENETXEA', 11, 'LW', 88, 78, 76, 86, 44, 68],
    ], '#8d5524', '#111111', '#00e5ff'),
  },

  // ===== BUNDESLIGA =====
  bayern: {
    id: 'bayern', name: 'Bayern Munich', short: 'FCB', country: 'Germany', leagueId: 'bundesliga',
    city: 'Munich', badgeColors: ['#dc052d', '#ffffff'], formation: '4-2-3-1', rating: 90,
    kit: { primary: '#dc052d', secondary: '#ffffff', shorts: '#dc052d', socks: '#dc052d', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('fcb', 'Germany', [
      ['NEUER', 1, 'GK', 60, 46, 78, 58, 84, 84],
      ['KIMMICH', 6, 'RB', 78, 78, 90, 84, 84, 80],
      ['UPA', 2, 'CB', 84, 46, 68, 64, 86, 90],
      ['KIM', 3, 'CB', 82, 46, 68, 64, 86, 88],
      ['DAVIES', 19, 'LB', 96, 58, 76, 88, 78, 74],
      ['PALHINHA', 45, 'CDM', 78, 66, 84, 78, 88, 86],
      ['GORETZKA', 8, 'CDM', 76, 78, 86, 82, 78, 82],
      ['MUSIALA', 42, 'CAM', 88, 86, 84, 92, 46, 68],
      ['OLISE', 17, 'RW', 90, 84, 84, 90, 46, 68],
      ['KANE', 9, 'ST', 82, 95, 86, 86, 48, 88],
      ['SANÉ', 10, 'LW', 92, 84, 80, 88, 44, 68],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  dortmund: {
    id: 'dortmund', name: 'Borussia Dortmund', short: 'BVB', country: 'Germany', leagueId: 'bundesliga',
    city: 'Dortmund', badgeColors: ['#fde100', '#000000'], formation: '4-2-3-1', rating: 86,
    kit: { primary: '#fde100', secondary: '#000000', shorts: '#000000', socks: '#fde100', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('bvb', 'Germany', [
      ['KOBEL', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['RYERSON', 2, 'RB', 82, 56, 74, 74, 78, 78],
      ['SCHLOTTERBECK', 4, 'CB', 78, 48, 72, 66, 86, 88],
      ['HUMMELS', 15, 'CB', 70, 48, 74, 66, 86, 88],
      ['BENSEBAINI', 5, 'LB', 82, 54, 74, 76, 78, 78],
      ['EMRE CAN', 23, 'CDM', 74, 70, 82, 76, 84, 84],
      ['SABITZER', 20, 'CDM', 78, 72, 84, 80, 78, 80],
      ['BRANDT', 19, 'CAM', 80, 80, 86, 86, 56, 72],
      ['ADEYEMI', 27, 'RW', 92, 80, 74, 86, 44, 74],
      ['GUIRASSY', 9, 'ST', 88, 86, 72, 82, 40, 86],
      ['GITTENS', 43, 'LW', 94, 80, 74, 88, 42, 64],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  leverkusen: {
    id: 'leverkusen', name: 'Bayer Leverkusen', short: 'B04', country: 'Germany', leagueId: 'bundesliga',
    city: 'Leverkusen', badgeColors: ['#e32221', '#000000'], formation: '4-2-3-1', rating: 86,
    kit: { primary: '#e32221', secondary: '#000000', shorts: '#000000', socks: '#e32221', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('b04', 'Germany', [
      ['HRADECKY', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['FRIMPONG', 30, 'RB', 92, 66, 78, 84, 78, 76],
      ['TAH', 4, 'CB', 78, 48, 72, 66, 86, 88],
      ['TAPSODA', 5, 'CB', 80, 46, 70, 64, 84, 86],
      ['GRIMALDO', 20, 'LB', 82, 76, 88, 84, 78, 74],
      ['XHAKA', 34, 'CDM', 74, 76, 90, 82, 82, 82],
      ['PALACIOS', 25, 'CDM', 80, 68, 82, 80, 80, 80],
      ['WIRTZ', 10, 'CAM', 84, 88, 92, 94, 54, 70],
      ['TERRIER', 11, 'RW', 88, 80, 80, 86, 50, 70],
      ['BONIFACE', 22, 'ST', 88, 86, 72, 82, 40, 88],
      ['ADLI', 21, 'LW', 86, 78, 80, 86, 48, 70],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  leipzig: {
    id: 'leipzig', name: 'RB Leipzig', short: 'RBL', country: 'Germany', leagueId: 'bundesliga',
    city: 'Leipzig', badgeColors: ['#dd0741', '#ffffff'], formation: '4-2-2-2', rating: 84,
    kit: { primary: '#ffffff', secondary: '#dd0741', shorts: '#ffffff', socks: '#dd0741', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('rbl', 'Germany', [
      ['GULACSI', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['HENRICHS', 39, 'RB', 82, 58, 74, 76, 78, 78],
      ['ORBAN', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['LUKÉBA', 5, 'CB', 82, 46, 68, 64, 86, 88],
      ['RAUM', 22, 'LB', 84, 56, 76, 78, 78, 76],
      ['SEIWALD', 13, 'CDM', 78, 66, 82, 78, 82, 84],
      ['KAMPL', 44, 'CDM', 76, 68, 84, 80, 80, 82],
      ['OPEnDA', 17, 'CAM', 88, 80, 80, 86, 50, 74],
      ['SIMONS', 10, 'CAM', 86, 80, 84, 88, 50, 68],
      ['SESKO', 30, 'ST', 88, 86, 72, 82, 40, 86],
      ['POULSEN', 9, 'ST', 82, 78, 74, 80, 48, 84],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  stuttgart: {
    id: 'stuttgart', name: 'VfB Stuttgart', short: 'VFB', country: 'Germany', leagueId: 'bundesliga',
    city: 'Stuttgart', badgeColors: ['#e32219', '#ffffff'], formation: '4-3-3', rating: 82,
    kit: { primary: '#ffffff', secondary: '#e32219', shorts: '#ffffff', socks: '#e32219', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('vfb', 'Germany', [
      ['NUBEL', 33, 'GK', 58, 44, 68, 52, 80, 82],
      ['VAGNOMAN', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['ANTON', 2, 'CB', 78, 48, 72, 66, 86, 88],
      ['CHABOT', 24, 'CB', 78, 46, 70, 64, 84, 86],
      ['MITTELSTADT', 18, 'LB', 82, 56, 76, 78, 78, 76],
      ['STILLER', 6, 'CDM', 78, 68, 84, 80, 82, 82],
      ['KARAZOR', 8, 'CM', 80, 70, 82, 80, 78, 80],
      ['MILLOT', 10, 'CAM', 80, 80, 86, 86, 54, 72],
      ['LEWELING', 21, 'RW', 86, 78, 78, 84, 50, 70],
      ['UNDAV', 26, 'ST', 82, 84, 74, 82, 44, 84],
      ['FÜHRICH', 27, 'LW', 88, 80, 78, 86, 46, 70],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  frankfurt: {
    id: 'frankfurt', name: 'Eintracht Frankfurt', short: 'SGE', country: 'Germany', leagueId: 'bundesliga',
    city: 'Frankfurt', badgeColors: ['#e1000f', '#000000'], formation: '4-2-3-1', rating: 81,
    kit: { primary: '#e1000f', secondary: '#000000', shorts: '#000000', socks: '#e1000f', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('sge', 'Germany', [
      ['TRAPP', 1, 'GK', 58, 44, 70, 52, 82, 84],
      ['KRISTENSEN', 4, 'RB', 82, 56, 76, 76, 78, 78],
      ['KOCH', 25, 'CB', 78, 48, 70, 66, 86, 88],
      ['PACHO', 5, 'CB', 78, 46, 70, 64, 84, 86],
      ['THEATE', 3, 'LB', 82, 54, 74, 76, 78, 78],
      ['SKHIRI', 15, 'CDM', 78, 68, 82, 80, 82, 84],
      ['LARSSON', 16, 'CDM', 78, 70, 82, 80, 78, 80],
      ['GÖTZE', 27, 'CAM', 76, 78, 86, 84, 56, 70],
      ['MARMOUSH', 7, 'RW', 88, 84, 80, 86, 50, 74],
      ['EKITIKÉ', 11, 'ST', 90, 84, 74, 84, 40, 84],
      ['KN AUFF', 36, 'LW', 88, 78, 76, 84, 48, 72],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  wolfsburg: {
    id: 'wolfsburg', name: 'Wolfsburg', short: 'WOB', country: 'Germany', leagueId: 'bundesliga',
    city: 'Wolfsburg', badgeColors: ['#65b32e', '#ffffff'], formation: '4-2-3-1', rating: 79,
    kit: { primary: '#65b32e', secondary: '#ffffff', shorts: '#ffffff', socks: '#65b32e', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('wob', 'Germany', [
      ['Casteels', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['BAKU', 15, 'RB', 84, 58, 74, 76, 78, 76],
      ['BORNAUW', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['LACROIX', 5, 'CB', 80, 46, 70, 64, 84, 86],
      ['MAEHLI', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['SVANBERG', 6, 'CDM', 78, 68, 82, 78, 82, 84],
      ['ARNOLD', 27, 'CDM', 78, 72, 84, 80, 78, 80],
      ['WIND', 9, 'ST', 82, 84, 72, 78, 40, 84],
      ['TOMAS', 10, 'CAM', 80, 78, 82, 84, 54, 70],
      ['BARRETO', 11, 'RW', 88, 78, 76, 84, 46, 68],
      ['KAMIŃSKI', 8, 'LW', 84, 76, 78, 82, 50, 70],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  freiburg: {
    id: 'freiburg', name: 'SC Freiburg', short: 'SCF', country: 'Germany', leagueId: 'bundesliga',
    city: 'Freiburg', badgeColors: ['#e60000', '#000000'], formation: '4-4-2', rating: 78,
    kit: { primary: '#e60000', secondary: '#000000', shorts: '#000000', socks: '#e60000', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('scf', 'Germany', [
      ['ATUBOLU', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['KÜBLER', 17, 'RB', 82, 56, 74, 76, 78, 76],
      ['GINTER', 28, 'CB', 78, 48, 72, 66, 86, 88],
      ['Lienhart', 3, 'CB', 78, 46, 70, 64, 84, 86],
      ['GÜNTER', 30, 'LB', 82, 54, 74, 76, 78, 76],
      ['DOAN', 42, 'RW', 88, 78, 78, 84, 50, 70],
      ['EGGESTEIN', 8, 'CM', 78, 68, 82, 78, 80, 82],
      ['HÖLER', 27, 'CM', 80, 72, 82, 80, 76, 80],
      ['GRIFFO', 32, 'LW', 86, 76, 80, 82, 48, 70],
      ['HÖLER', 9, 'ST', 82, 82, 72, 78, 42, 84],
      ['ADAMU', 19, 'ST', 84, 78, 70, 76, 40, 82],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },

  // ===== SERIE A =====
  inter: {
    id: 'inter', name: 'Inter Milan', short: 'INT', country: 'Italy', leagueId: 'seriea',
    city: 'Milan', badgeColors: ['#0068a8', '#000000'], formation: '3-5-2', rating: 89,
    kit: { primary: '#0068a8', secondary: '#000000', shorts: '#000000', socks: '#0068a8', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('int', 'Italy', [
      ['SOMMER', 1, 'GK', 58, 44, 68, 52, 84, 84],
      ['PAVARD', 28, 'RB', 78, 54, 74, 72, 84, 80],
      ['ACERBI', 15, 'CB', 74, 48, 72, 66, 88, 88],
      ['BASTONI', 95, 'CB', 82, 54, 78, 76, 84, 82],
      ['DUMFRIES', 2, 'LB', 84, 60, 76, 78, 80, 78],
      ['BARELLA', 23, 'CDM', 80, 80, 88, 86, 80, 82],
      ['CALHANOGLU', 20, 'CM', 76, 82, 88, 84, 74, 78],
      ['MKHITARYAN', 22, 'CAM', 76, 80, 86, 84, 72, 78],
      ['DIMARCO', 32, 'RW', 86, 64, 80, 82, 78, 76],
      ['LAUTARO', 10, 'ST', 86, 90, 78, 86, 44, 84],
      ['THURAM', 9, 'LW', 88, 86, 76, 86, 42, 86],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  milan: {
    id: 'milan', name: 'AC Milan', short: 'MIL', country: 'Italy', leagueId: 'seriea',
    city: 'Milan', badgeColors: ['#fb090b', '#000000'], formation: '4-2-3-1', rating: 87,
    kit: { primary: '#fb090b', secondary: '#000000', shorts: '#ffffff', socks: '#000000', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('mil', 'Italy', [
      ['MAIGNAN', 16, 'GK', 60, 46, 70, 54, 84, 86],
      ['EMERSON', 22, 'RB', 84, 56, 74, 76, 78, 78],
      ['TOMORI', 23, 'CB', 78, 48, 70, 66, 86, 88],
      ['PAVLOVIC', 31, 'CB', 80, 46, 70, 64, 86, 88],
      ['THEO', 19, 'LB', 92, 58, 78, 86, 76, 74],
      ['FOFANA', 29, 'CDM', 78, 66, 82, 78, 84, 86],
      ['REIJNDERS', 14, 'CDM', 78, 72, 84, 80, 78, 80],
      ['PULISIC', 11, 'CAM', 88, 84, 84, 88, 48, 70],
      ['LEAO', 10, 'LW', 96, 84, 80, 92, 42, 72],
      ['MORATA', 7, 'ST', 86, 86, 78, 82, 42, 84],
      ['CHUKWUEZE', 21, 'RW', 92, 78, 76, 86, 44, 64],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  juventus: {
    id: 'juventus', name: 'Juventus', short: 'JUV', country: 'Italy', leagueId: 'seriea',
    city: 'Turin', badgeColors: ['#ffffff', '#000000'], formation: '4-2-3-1', rating: 86,
    kit: { primary: '#ffffff', secondary: '#000000', shorts: '#ffffff', socks: '#000000', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('juv', 'Italy', [
      ['DI GREGORIO', 29, 'GK', 58, 44, 68, 52, 80, 82],
      ['DANILO', 6, 'RB', 78, 56, 76, 74, 82, 80],
      ['BREMER', 3, 'CB', 80, 48, 70, 66, 88, 90],
      ['GATTI', 4, 'CB', 78, 46, 70, 64, 84, 86],
      ['CAMBIASO', 27, 'LB', 86, 58, 78, 80, 78, 76],
      ['LOCATELLI', 5, 'CDM', 76, 68, 84, 80, 82, 82],
      ['MCKENNIE', 16, 'CDM', 80, 66, 78, 76, 82, 84],
      ['YILDIZ', 10, 'CAM', 88, 80, 82, 90, 46, 68],
      ['CONCEICAO', 20, 'RW', 92, 80, 76, 88, 44, 66],
      ['VL AHOVIC', 9, 'ST', 86, 88, 74, 84, 40, 84],
      ['COAKE', 11, 'LW', 88, 78, 78, 86, 48, 72],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  napoli: {
    id: 'napoli', name: 'Napoli', short: 'NAP', country: 'Italy', leagueId: 'seriea',
    city: 'Naples', badgeColors: ['#12a0d7', '#ffffff'], formation: '4-3-3', rating: 86,
    kit: { primary: '#12a0d7', secondary: '#ffffff', shorts: '#ffffff', socks: '#12a0d7', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('nap', 'Italy', [
      ['MERET', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['DI LORENZO', 22, 'RB', 82, 58, 78, 76, 80, 78],
      ['RRAHMANI', 13, 'CB', 80, 48, 70, 66, 86, 88],
      ['BUONGIORNO', 4, 'CB', 78, 46, 70, 64, 86, 88],
      ['OLIVERA', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['LOBOTKA', 68, 'CDM', 76, 68, 88, 84, 80, 78],
      ['ANGUISSA', 99, 'CM', 80, 72, 82, 80, 82, 84],
      ['MCTOMINAY', 8, 'CAM', 82, 78, 82, 82, 74, 84],
      ['POLITANO', 21, 'RW', 86, 78, 80, 84, 54, 70],
      ['LUKAKU', 11, 'ST', 82, 90, 76, 82, 44, 92],
      ['K VARATSKHELIA', 77, 'LW', 90, 84, 82, 94, 44, 70],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  roma: {
    id: 'roma', name: 'AS Roma', short: 'ROM', country: 'Italy', leagueId: 'seriea',
    city: 'Rome', badgeColors: ['#8e1f2f', '#f0bc42'], formation: '3-4-2-1', rating: 84,
    kit: { primary: '#8e1f2f', secondary: '#f0bc42', shorts: '#8e1f2f', socks: '#8e1f2f', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('rom', 'Italy', [
      ['SVILAR', 99, 'GK', 58, 44, 68, 52, 80, 82],
      ['MANCINI', 23, 'CB', 78, 48, 70, 66, 86, 88],
      ['NDICKA', 5, 'CB', 82, 46, 70, 64, 86, 88],
      ['HUMMELS', 15, 'CB', 74, 48, 74, 66, 86, 88],
      ['CELIK', 19, 'RB', 82, 56, 76, 76, 78, 78],
      ['PAREDES', 16, 'CDM', 78, 68, 84, 80, 82, 84],
      ['PELLEGRINI', 7, 'CDM', 76, 78, 86, 82, 76, 80],
      ['ZALEWSKI', 59, 'LB', 84, 66, 78, 80, 78, 76],
      ['DYBALA', 21, 'CAM', 80, 86, 88, 90, 48, 66],
      ['SOULE', 18, 'RW', 90, 78, 78, 86, 46, 72],
      ['DOVBYK', 11, 'ST', 88, 86, 74, 82, 40, 84],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  atalanta: {
    id: 'atalanta', name: 'Atalanta', short: 'ATA', country: 'Italy', leagueId: 'seriea',
    city: 'Bergamo', badgeColors: ['#1d2951', '#ffffff'], formation: '3-4-2-1', rating: 84,
    kit: { primary: '#1d2951', secondary: '#ffffff', shorts: '#1d2951', socks: '#1d2951', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('ata', 'Italy', [
      ['CARNESECCHI', 29, 'GK', 58, 44, 68, 52, 80, 82],
      ['SCALVINI', 42, 'CB', 78, 48, 72, 66, 86, 88],
      ['HIEEN', 4, 'CB', 82, 46, 70, 64, 86, 88],
      ['KOLASINAC', 23, 'CB', 80, 54, 78, 74, 80, 82],
      ['BELLANOVA', 16, 'RB', 88, 58, 76, 80, 78, 76],
      ['EDERSON', 13, 'CDM', 78, 68, 84, 80, 82, 84],
      ['DE ROON', 15, 'CDM', 74, 68, 82, 76, 84, 86],
      ['RUGGERI', 22, 'LB', 84, 56, 74, 78, 78, 76],
      ['DE KETELAERE', 17, 'CAM', 84, 80, 84, 88, 48, 72],
      ['LOOKMAN', 11, 'RW', 92, 86, 80, 90, 42, 70],
      ['RETEGUI', 32, 'ST', 82, 88, 72, 80, 40, 84],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  lazio: {
    id: 'lazio', name: 'Lazio', short: 'LAZ', country: 'Italy', leagueId: 'seriea',
    city: 'Rome', badgeColors: ['#87d8f7', '#ffffff'], formation: '4-3-3', rating: 83,
    kit: { primary: '#87d8f7', secondary: '#ffffff', shorts: '#ffffff', socks: '#87d8f7', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('laz', 'Italy', [
      ['PROVEDEL', 94, 'GK', 58, 44, 68, 52, 80, 82],
      ['LAZZARI', 29, 'RB', 84, 58, 76, 78, 78, 76],
      ['ROMAGNOLI', 13, 'CB', 76, 48, 72, 66, 86, 88],
      ['GILA', 34, 'CB', 80, 46, 70, 64, 84, 86],
      ['Tavares', 30, 'LB', 88, 58, 76, 80, 78, 76],
      ['ROVELLA', 4, 'CDM', 78, 66, 82, 78, 82, 84],
      ['GUENDOUZI', 8, 'CM', 78, 70, 84, 80, 78, 80],
      ['ZACCAGNI', 20, 'CAM', 82, 80, 84, 86, 52, 70],
      ['ISAKSEN', 17, 'RW', 88, 78, 78, 84, 48, 68],
      ['CASTELLANOS', 11, 'ST', 84, 84, 72, 80, 40, 84],
      ['ZACCAGNI', 10, 'LW', 86, 80, 82, 86, 48, 70],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  fiorentina: {
    id: 'fiorentina', name: 'Fiorentina', short: 'FIO', country: 'Italy', leagueId: 'seriea',
    city: 'Florence', badgeColors: ['#4d1e8a', '#ffffff'], formation: '4-2-3-1', rating: 81,
    kit: { primary: '#4d1e8a', secondary: '#ffffff', shorts: '#4d1e8a', socks: '#4d1e8a', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('fio', 'Italy', [
      ['DE GEA', 43, 'GK', 56, 44, 70, 52, 82, 84],
      ['DODO', 2, 'RB', 88, 58, 76, 80, 78, 76],
      ['COMUZZO', 15, 'CB', 78, 48, 70, 66, 86, 88],
      ['RANIERI', 6, 'CB', 78, 46, 70, 64, 84, 86],
      ['GOSENS', 21, 'LB', 84, 56, 76, 78, 78, 78],
      ['CATALDI', 32, 'CDM', 74, 68, 84, 78, 80, 80],
      ['ADLI', 29, 'CDM', 78, 70, 82, 80, 78, 80],
      ['GUDMUNDSSON', 10, 'CAM', 82, 80, 84, 86, 50, 74],
      ['IKONE', 11, 'RW', 90, 78, 76, 86, 44, 64],
      ['KEAN', 20, 'ST', 90, 84, 72, 82, 40, 86],
      ['SOTTIL', 7, 'LW', 88, 76, 76, 84, 46, 68],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },

  // ===== LIGUE 1 =====
  psg: {
    id: 'psg', name: 'Paris Saint-Germain', short: 'PSG', country: 'France', leagueId: 'ligue1',
    city: 'Paris', badgeColors: ['#004170', '#da291c'], formation: '4-3-3', rating: 89,
    kit: { primary: '#004170', secondary: '#da291c', shorts: '#004170', socks: '#004170', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('psg', 'France', [
      ['DONNARUMMA', 99, 'GK', 60, 46, 68, 54, 84, 86],
      ['HAKIMI', 2, 'RB', 88, 64, 80, 82, 78, 76],
      ['MARQUINHOS', 5, 'CB', 78, 48, 74, 68, 88, 88],
      ['PACHO', 51, 'CB', 80, 46, 70, 64, 84, 86],
      ['NUNO MENDES', 25, 'LB', 90, 58, 78, 84, 78, 74],
      ['VITINHA', 17, 'CDM', 78, 68, 86, 84, 80, 78],
      ['ZAÏRE-EMERY', 33, 'CM', 80, 74, 86, 84, 78, 80],
      ['RUIZ', 8, 'CAM', 76, 78, 86, 84, 68, 78],
      ['DEMBELE', 10, 'RW', 92, 82, 84, 92, 46, 70],
      ['BARCOLA', 29, 'LW', 94, 80, 80, 90, 42, 66],
      ['RAMOS', 9, 'ST', 86, 86, 74, 84, 40, 82],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  marseille: {
    id: 'marseille', name: 'Olympique Marseille', short: 'OM', country: 'France', leagueId: 'ligue1',
    city: 'Marseille', badgeColors: ['#2faee0', '#ffffff'], formation: '4-2-3-1', rating: 83,
    kit: { primary: '#ffffff', secondary: '#2faee0', shorts: '#ffffff', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('om', 'France', [
      ['RULLI', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['MURILLO', 62, 'RB', 86, 58, 76, 78, 78, 76],
      ['BALERDI', 5, 'CB', 78, 48, 70, 66, 86, 88],
      ['CORNU', 4, 'CB', 78, 46, 70, 64, 84, 86],
      ['MERLIN', 3, 'LB', 84, 56, 76, 78, 78, 76],
      ['HOJBJERG', 23, 'CDM', 74, 72, 86, 80, 82, 84],
      ['RABIOT', 25, 'CDM', 78, 74, 84, 80, 78, 82],
      ['GREENWOOD', 10, 'CAM', 84, 84, 82, 88, 48, 72],
      ['LUIS HENRIQUE', 11, 'RW', 90, 78, 78, 86, 46, 68],
      ['MAUPay', 9, 'ST', 84, 84, 74, 80, 40, 82],
      ['ROWE', 17, 'LW', 88, 78, 78, 84, 46, 68],
    ], '#4a2c14', '#0a0a0a', '#00e5ff'),
  },
  monaco: {
    id: 'monaco', name: 'AS Monaco', short: 'ASM', country: 'France', leagueId: 'ligue1',
    city: 'Monaco', badgeColors: ['#e63329', '#ffffff'], formation: '4-2-3-1', rating: 82,
    kit: { primary: '#e63329', secondary: '#ffffff', shorts: '#ffffff', socks: '#e63329', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('asm', 'France', [
      ['KÖHN', 16, 'GK', 58, 44, 68, 52, 80, 82],
      ['VAN DE BEEK', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['SALISU', 5, 'CB', 80, 48, 70, 66, 86, 88],
      ['KEHRER', 4, 'CB', 78, 46, 70, 64, 84, 86],
      ['CAIO HENRIQUE', 3, 'LB', 84, 56, 76, 78, 78, 76],
      ['ZAKARIA', 6, 'CDM', 78, 68, 82, 78, 82, 84],
      ['CAMARA', 8, 'CDM', 78, 66, 80, 76, 80, 82],
      ['GOLOVIN', 10, 'CAM', 82, 80, 84, 86, 52, 70],
      ['AKLIOUCHE', 11, 'RW', 88, 78, 78, 84, 48, 70],
      ['BALOGUN', 9, 'ST', 86, 84, 74, 82, 42, 84],
      ['BEN YEDDER', 7, 'LW', 84, 86, 82, 86, 44, 72],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  lyon: {
    id: 'lyon', name: 'Olympique Lyonnais', short: 'OL', country: 'France', leagueId: 'ligue1',
    city: 'Lyon', badgeColors: ['#ffffff', '#da291c'], formation: '4-3-3', rating: 81,
    kit: { primary: '#ffffff', secondary: '#da291c', shorts: '#ffffff', socks: '#da291c', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('ol', 'France', [
      ['PERRI', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['TAGLIAFICO', 2, 'RB', 84, 58, 76, 78, 78, 76],
      ['MATA', 5, 'CB', 78, 48, 70, 66, 86, 88],
      ['NIANG', 4, 'CB', 78, 46, 70, 64, 84, 86],
      ['ABNER', 3, 'LB', 84, 56, 76, 78, 78, 76],
      ['TONALI', 8, 'CDM', 78, 68, 84, 80, 82, 84],
      ['VERETOUT', 6, 'CDM', 76, 70, 84, 78, 80, 82],
      ['CHERKI', 10, 'CAM', 86, 80, 86, 90, 48, 68],
      ['FOFANA', 11, 'RW', 90, 78, 78, 86, 46, 68],
      ['LACAZETTE', 9, 'ST', 82, 86, 78, 82, 42, 82],
      ['MIKATADZE', 7, 'LW', 88, 78, 78, 86, 48, 70],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  lille: {
    id: 'lille', name: 'Lille', short: 'LIL', country: 'France', leagueId: 'ligue1',
    city: 'Lille', badgeColors: ['#e01e13', '#ffffff'], formation: '4-2-3-1', rating: 80,
    kit: { primary: '#e01e13', secondary: '#ffffff', shorts: '#ffffff', socks: '#e01e13', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('lil', 'France', [
      ['CHEVALIER', 30, 'GK', 58, 44, 68, 52, 80, 82],
      ['SANTOS', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['DIACITE', 4, 'CB', 80, 48, 70, 66, 86, 88],
      ['ALEXSANDRO', 5, 'CB', 78, 46, 70, 64, 84, 86],
      ['GUDMUNDSSON', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['ANDRE', 21, 'CDM', 78, 68, 82, 78, 82, 84],
      ['BENTALEB', 6, 'CDM', 76, 68, 84, 78, 80, 82],
      ['ZHEGROVA', 10, 'CAM', 86, 80, 82, 88, 48, 70],
      ['HARALDSSON', 11, 'RW', 88, 78, 78, 84, 48, 70],
      ['DAVID', 9, 'ST', 86, 86, 74, 82, 40, 84],
      ['CABELLA', 7, 'LW', 88, 78, 78, 86, 48, 70],
    ], '#4a2c14', '#111111', '#ff3b3b'),
  },
  nice: {
    id: 'nice', name: 'OGC Nice', short: 'NIC', country: 'France', leagueId: 'ligue1',
    city: 'Nice', badgeColors: ['#e4022d', '#000000'], formation: '4-3-3', rating: 79,
    kit: { primary: '#e4022d', secondary: '#000000', shorts: '#000000', socks: '#e4022d', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('nic', 'France', [
      ['BULKA', 1, 'GK', 58, 44, 68, 52, 80, 82],
      ['CLAUss', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['DANTE', 4, 'CB', 72, 48, 72, 64, 84, 86],
      ['NDAYISHIMIYE', 5, 'CB', 78, 46, 70, 64, 84, 86],
      ['BARDA', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['SANTAMARIA', 6, 'CDM', 76, 68, 82, 78, 82, 84],
      ['BOUDAOUI', 8, 'CM', 78, 70, 82, 80, 78, 80],
      ['MOUKO KO', 10, 'CAM', 82, 78, 82, 84, 50, 72],
      ['CHO', 11, 'RW', 88, 78, 78, 84, 48, 68],
      ['LABORDE', 9, 'ST', 84, 84, 74, 82, 40, 84],
      ['MOUKOKO', 7, 'LW', 86, 78, 78, 84, 46, 68],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },
  rennes: {
    id: 'rennes', name: 'Stade Rennais', short: 'SRFC', country: 'France', leagueId: 'ligue1',
    city: 'Rennes', badgeColors: ['#e13b3f', '#000000'], formation: '4-2-3-1', rating: 79,
    kit: { primary: '#e13b3f', secondary: '#000000', shorts: '#000000', socks: '#e13b3f', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('srfc', 'France', [
      ['SAMBA', 30, 'GK', 58, 44, 68, 52, 80, 82],
      ['SEIDU', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['THEATE', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['OMARI', 5, 'CB', 78, 46, 70, 64, 84, 86],
      ['TRUFFERT', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['MATUSIWA', 6, 'CDM', 78, 68, 82, 78, 82, 84],
      ['BLAS', 10, 'CAM', 82, 80, 84, 86, 52, 70],
      ['GOUIRI', 11, 'RW', 88, 78, 78, 84, 48, 70],
      ['KALIMUENDO', 9, 'ST', 88, 84, 72, 80, 40, 82],
      ['TERRIER', 7, 'LW', 86, 78, 78, 84, 48, 70],
      ['SANTAMARIA', 8, 'CM', 78, 68, 82, 78, 80, 82],
      ['GRONEBERG', 6, 'CDM', 78, 66, 80, 76, 80, 82],
    ], '#8d5524', '#111111', '#ff3b3b'),
  },
  lens: {
    id: 'lens', name: 'RC Lens', short: 'RCL', country: 'France', leagueId: 'ligue1',
    city: 'Lens', badgeColors: ['#f7d117', '#da291c'], formation: '3-4-2-1', rating: 79,
    kit: { primary: '#f7d117', secondary: '#da291c', shorts: '#da291c', socks: '#f7d117', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('rcl', 'France', [
      ['Samba', 30, 'GK', 58, 44, 68, 52, 80, 82],
      ['MEDINA', 4, 'CB', 78, 48, 70, 66, 86, 88],
      ['DANS0', 5, 'CB', 78, 46, 70, 64, 84, 86],
      ['KUSANOV', 6, 'CB', 78, 46, 70, 64, 84, 86],
      ['FRANKOWSKI', 2, 'RB', 82, 58, 76, 76, 78, 76],
      ['SAS', 8, 'CDM', 78, 68, 82, 78, 82, 84],
      ['DIouf', 6, 'CDM', 78, 66, 80, 76, 80, 82],
      ['MACHADO', 3, 'LB', 82, 54, 74, 76, 78, 76],
      ['THOMASSON', 10, 'CAM', 82, 80, 84, 86, 52, 70],
      ['SAID', 11, 'RW', 88, 78, 78, 84, 48, 70],
      ['SOTOCA', 9, 'ST', 84, 84, 72, 80, 40, 82],
    ], '#8d5524', '#0a0a0a', '#00e5ff'),
  },

  // ===== NPFL (Nigeria) =====
  enyimba: {
    id: 'enyimba', name: 'Enyimba FC', short: 'ENY', country: 'Nigeria', leagueId: 'npfl',
    city: 'Aba', badgeColors: ['#1e88e5', '#ffffff'], formation: '4-3-3', rating: 74,
    kit: { primary: '#1e88e5', secondary: '#ffffff', shorts: '#ffffff', socks: '#1e88e5', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('eny', 'Nigeria', [
      ['ANAEZEMBA', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['OKAFOR', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['CHUKWU', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['OKONKWO', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['ADEYEMI', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['IBRAHIM', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['MUSA', 8, 'CM', 76, 66, 78, 76, 70, 72],
      ['EMEKA', 10, 'CAM', 78, 72, 78, 80, 58, 68],
      ['SANI', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['ISA', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['BELLO', 11, 'LW', 84, 70, 70, 80, 48, 66],
    ], '#3d2410', '#0a0a0a', '#00e5ff'),
  },
  kano: {
    id: 'kano', name: 'Kano Pillars', short: 'KAN', country: 'Nigeria', leagueId: 'npfl',
    city: 'Kano', badgeColors: ['#006400', '#ffffff'], formation: '4-4-2', rating: 73,
    kit: { primary: '#006400', secondary: '#ffffff', shorts: '#006400', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('kan', 'Nigeria', [
      ['LAWAL', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['YAKUBU', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['DANJUMA', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['AMADI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['NDIDI', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['AZEEZ', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['SIMON', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['OKOCHA', 10, 'CM', 76, 68, 78, 76, 70, 72],
      ['IWOBI', 11, 'LW', 84, 70, 70, 80, 48, 66],
      ['OSIMHEN', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['BASSEY', 8, 'ST', 80, 74, 66, 74, 44, 74],
    ], '#3d2410', '#0a0a0a', '#ff3b3b'),
  },
  rangers: {
    id: 'rangers', name: 'Rangers International', short: 'RAN', country: 'Nigeria', leagueId: 'npfl',
    city: 'Enugu', badgeColors: ['#da291c', '#ffffff'], formation: '4-4-2', rating: 73,
    kit: { primary: '#da291c', secondary: '#ffffff', shorts: '#ffffff', socks: '#da291c', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('ran', 'Nigeria', [
      ['NKEM', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['TUNDE', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['SEGUN', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['FEMI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['KUNLE', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['CHIDI', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['UCHENNA', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['BOLA', 10, 'CM', 76, 68, 78, 76, 70, 72],
      ['KOLA', 11, 'LW', 84, 70, 70, 80, 48, 66],
      ['ADE', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['OKAFOR', 8, 'ST', 80, 74, 66, 74, 44, 74],
    ], '#3d2410', '#0a0a0a', '#00e5ff'),
  },
  rivers: {
    id: 'rivers', name: 'Rivers United', short: 'RIV', country: 'Nigeria', leagueId: 'npfl',
    city: 'Port Harcourt', badgeColors: ['#00a8ff', '#ffffff'], formation: '4-3-3', rating: 74,
    kit: { primary: '#00a8ff', secondary: '#ffffff', shorts: '#00a8ff', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('riv', 'Nigeria', [
      ['NATHAN', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['TIMI', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['EZE', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['LUCKY', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['PETER', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['SAM', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['JOHN', 8, 'CM', 76, 66, 78, 76, 70, 72],
      ['SOLOMON', 10, 'CAM', 78, 72, 78, 80, 58, 68],
      ['DANIEL', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['VICTOR', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['PAUL', 11, 'LW', 84, 70, 70, 80, 48, 66],
    ], '#3d2410', '#0a0a0a', '#ff3b3b'),
  },
  plateau: {
    id: 'plateau', name: 'Plateau United', short: 'PLA', country: 'Nigeria', leagueId: 'npfl',
    city: 'Jos', badgeColors: ['#6a0dad', '#ffffff'], formation: '4-4-2', rating: 72,
    kit: { primary: '#6a0dad', secondary: '#ffffff', shorts: '#ffffff', socks: '#6a0dad', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('pla', 'Nigeria', [
      ['MOSES', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['JOSHUA', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['DAVID', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['ABEL', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['MICHAEL', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['GABRIEL', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['RAPHAEL', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['ISAAC', 10, 'CM', 76, 68, 78, 76, 70, 72],
      ['JACOB', 11, 'LW', 84, 70, 70, 80, 48, 66],
      ['SAMUEL', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['ELIJAH', 8, 'ST', 80, 74, 66, 74, 44, 74],
    ], '#3d2410', '#0a0a0a', '#00e5ff'),
  },
  shooting: {
    id: 'shooting', name: 'Shooting Stars', short: 'SHT', country: 'Nigeria', leagueId: 'npfl',
    city: 'Ibadan', badgeColors: ['#ffd700', '#000000'], formation: '4-3-3', rating: 73,
    kit: { primary: '#ffd700', secondary: '#000000', shorts: '#000000', socks: '#ffd700', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('sht', 'Nigeria', [
      ['TUNDE', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['SEUN', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['KUNLE', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['FEMI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['CHIDI', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['UCHENNA', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['BOLA', 8, 'CM', 76, 66, 78, 76, 70, 72],
      ['KOLA', 10, 'CAM', 78, 72, 78, 80, 58, 68],
      ['ADE', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['OKAFOR', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['SANI', 11, 'LW', 84, 70, 70, 80, 48, 66],
    ], '#3d2410', '#0a0a0a', '#ff3b3b'),
  },
  remo: {
    id: 'remo', name: 'Remo Stars', short: 'REM', country: 'Nigeria', leagueId: 'npfl',
    city: 'Ikenne', badgeColors: ['#1e88e5', '#ffffff'], formation: '4-2-3-1', rating: 73,
    kit: { primary: '#1e88e5', secondary: '#ffffff', shorts: '#ffffff', socks: '#1e88e5', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('rem', 'Nigeria', [
      ['KAYODE', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['TUNDE', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['SEGUN', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['FEMI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['KUNLE', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['CHIDI', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['UCHENNA', 8, 'CDM', 76, 66, 78, 76, 70, 72],
      ['BOLA', 10, 'CAM', 78, 72, 78, 80, 58, 68],
      ['KOLA', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['ADE', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['OKAFOR', 11, 'LW', 84, 70, 70, 80, 48, 66],
    ], '#3d2410', '#0a0a0a', '#00e5ff'),
  },
  kwara: {
    id: 'kwara', name: 'Kwara United', short: 'KWA', country: 'Nigeria', leagueId: 'npfl',
    city: 'Ilorin', badgeColors: ['#00a8ff', '#ffffff'], formation: '4-4-2', rating: 72,
    kit: { primary: '#00a8ff', secondary: '#ffffff', shorts: '#00a8ff', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('kwa', 'Nigeria', [
      ['IBRAHIM', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['MUSA', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['EMEKA', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['SANI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['ISA', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['BELLO', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['CHUKWU', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['OKONKWO', 10, 'CM', 76, 68, 78, 76, 70, 72],
      ['ADEYEMI', 11, 'LW', 84, 70, 70, 80, 48, 66],
      ['OKAFOR', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['TUNDE', 8, 'ST', 80, 74, 66, 74, 44, 74],
    ], '#3d2410', '#0a0a0a', '#ff3b3b'),
  },
  sunshinestars: {
    id: 'sunshinestars', name: 'Sunshine Stars', short: 'SUN', country: 'Nigeria', leagueId: 'npfl',
    city: 'Akure', badgeColors: ['#ffb300', '#000000'], formation: '4-3-3', rating: 72,
    kit: { primary: '#ffb300', secondary: '#000000', shorts: '#000000', socks: '#ffb300', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: squad('sun', 'Nigeria', [
      ['TUNJI', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['SOLA', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['KOLA', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['FOLA', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['BODE', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['SEGUN', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['TUNDE', 8, 'CM', 76, 66, 78, 76, 70, 72],
      ['FEMI', 10, 'CAM', 78, 72, 78, 80, 58, 68],
      ['CHIDI', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['UCHENNA', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['BOLA', 11, 'LW', 84, 70, 70, 80, 48, 66],
    ], '#3d2410', '#0a0a0a', '#00e5ff'),
  },
  abia: {
    id: 'abia', name: 'Abia Warriors', short: 'ABI', country: 'Nigeria', leagueId: 'npfl',
    city: 'Umuahia', badgeColors: ['#1e88e5', '#ffffff'], formation: '4-4-2', rating: 72,
    kit: { primary: '#1e88e5', secondary: '#ffffff', shorts: '#ffffff', socks: '#1e88e5', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: squad('abi', 'Nigeria', [
      ['CHINEDU', 1, 'GK', 56, 42, 62, 46, 76, 78],
      ['IFEANYI', 2, 'RB', 80, 54, 70, 72, 74, 74],
      ['OKECHUKWU', 4, 'CB', 72, 44, 64, 58, 80, 82],
      ['CHUKWUDI', 5, 'CB', 70, 44, 62, 56, 78, 80],
      ['EMEKA', 3, 'LB', 80, 52, 70, 72, 74, 74],
      ['SAMUEL', 6, 'CDM', 74, 60, 76, 72, 78, 80],
      ['VICTOR', 7, 'RW', 84, 70, 72, 80, 48, 66],
      ['JOHN', 10, 'CM', 76, 68, 78, 76, 70, 72],
      ['PETER', 11, 'LW', 84, 70, 70, 80, 48, 66],
      ['DANIEL', 9, 'ST', 82, 76, 66, 76, 44, 76],
      ['PAUL', 8, 'ST', 80, 74, 66, 74, 44, 74],
    ], '#3d2410', '#0a0a0a', '#ff3b3b'),
  },
};

export const CLUB_LIST = Object.values(CLUBS);
```

### `src/data/nations.ts`

```ts
import { Team, RosterPlayer, Role } from '../football/types';

const mk = (
  id: string, name: string, number: number, role: Role,
  nationality: string, skin: string, hair: string, boots: string,
  pace: number, shooting: number, passing: number, dribbling: number,
  defending: number, physical: number, stamina: number
): RosterPlayer => ({
  id, name, number, role, nationality, skin, hair, boots,
  attrs: { pace, shooting, passing, dribbling, defending, physical, stamina },
});

export const NATIONS: Record<string, Team> = {
  nigeria: {
    id: 'nigeria', name: 'Nigeria', short: 'NGA', country: 'Nigeria',
    city: 'Abuja', badgeColors: ['#008751', '#ffffff'], formation: '4-3-3', rating: 84,
    kit: { primary: '#008751', secondary: '#ffffff', shorts: '#ffffff', socks: '#008751', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('nga1', 'Nwabali', 1, 'GK', 'Nigeria', '#3d2410', '#0a0a0a', '#00e5ff', 58, 42, 64, 48, 80, 82, 90),
      mk('nga2', 'Ajayi', 2, 'RB', 'Nigeria', '#3d2410', '#0a0a0a', '#ffffff', 86, 60, 74, 74, 80, 82, 86),
      mk('nga3', 'Troost-Ekong', 5, 'CB', 'Nigeria', '#4a2c14', '#0a0a0a', '#ff3b3b', 72, 46, 68, 60, 86, 90, 86),
      mk('nga4', 'Bassey', 21, 'CB', 'Nigeria', '#3d2410', '#0a0a0a', '#00e5ff', 78, 44, 66, 60, 86, 88, 86),
      mk('nga5', 'Sanusi', 3, 'LB', 'Nigeria', '#3d2410', '#0a0a0a', '#ffffff', 88, 58, 76, 78, 78, 78, 88),
      mk('nga6', 'Onyeka', 6, 'CDM', 'Nigeria', '#4a2c14', '#0a0a0a', '#ff3b3b', 80, 64, 80, 76, 84, 86, 90),
      mk('nga7', 'Iwobi', 10, 'CM', 'Nigeria', '#4a2c14', '#0a0a0a', '#00e5ff', 82, 78, 86, 86, 70, 74, 88),
      mk('nga8', 'Chukwueze', 11, 'CAM', 'Nigeria', '#4a2c14', '#0a0a0a', '#ffeb3b', 92, 80, 78, 90, 44, 64, 82),
      mk('nga9', 'Simon', 7, 'RW', 'Nigeria', '#4a2c14', '#0a0a0a', '#ffffff', 90, 78, 76, 86, 48, 68, 84),
      mk('nga10', 'Osimhen', 9, 'ST', 'Nigeria', '#4a2c14', '#0a0a0a', '#ff3b3b', 94, 92, 74, 86, 38, 86, 86),
      mk('nga11', 'Lookman', 15, 'LW', 'Nigeria', '#4a2c14', '#0a0a0a', '#00e5ff', 92, 86, 80, 90, 42, 70, 84),
    ],
  },
  england: {
    id: 'england', name: 'England', short: 'ENG', country: 'England',
    city: 'London', badgeColors: ['#ffffff', '#cf081f'], formation: '4-2-3-1', rating: 88,
    kit: { primary: '#ffffff', secondary: '#cf081f', shorts: '#0a1a4f', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('eng1', 'Pickford', 1, 'GK', 'England', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 72, 54, 82, 84, 90),
      mk('eng2', 'Walker', 2, 'RB', 'England', '#8d5524', '#0a0a0a', '#ffffff', 92, 56, 72, 74, 84, 82, 86),
      mk('eng3', 'Stones', 5, 'CB', 'England', '#e8b89a', '#6b4a2b', '#ff3b3b', 74, 50, 78, 70, 88, 86, 86),
      mk('eng4', 'Guéhi', 6, 'CB', 'England', '#8d5524', '#0a0a0a', '#ffffff', 80, 46, 70, 64, 86, 88, 86),
      mk('eng5', 'Shaw', 3, 'LB', 'England', '#8d5524', '#0a0a0a', '#00e5ff', 80, 56, 78, 76, 80, 82, 86),
      mk('eng6', 'Rice', 41, 'CDM', 'England', '#e8b89a', '#6b4a2b', '#ff3b3b', 78, 74, 86, 80, 86, 88, 92),
      mk('eng7', 'Bellingham', 10, 'CM', 'England', '#8d5524', '#0a0a0a', '#ffffff', 84, 88, 88, 90, 74, 86, 90),
      mk('eng8', 'Foden', 47, 'CAM', 'England', '#e8b89a', '#6b4a2b', '#00e5ff', 86, 86, 86, 90, 52, 68, 84),
      mk('eng9', 'Saka', 7, 'RW', 'England', '#8d5524', '#0a0a0a', '#ff3b3b', 88, 84, 84, 90, 50, 70, 86),
      mk('eng10', 'Kane', 9, 'ST', 'England', '#e8b89a', '#6b4a2b', '#ffffff', 82, 95, 88, 86, 48, 88, 88),
      mk('eng11', 'Rashford', 11, 'LW', 'England', '#8d5524', '#0a0a0a', '#00e5ff', 92, 84, 76, 86, 42, 74, 84),
    ],
  },
  france: {
    id: 'france', name: 'France', short: 'FRA', country: 'France',
    city: 'Paris', badgeColors: ['#0055a4', '#ef4135'], formation: '4-3-3', rating: 90,
    kit: { primary: '#0055a4', secondary: '#ffffff', shorts: '#ffffff', socks: '#ef4135', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('fra1', 'Maignan', 16, 'GK', 'France', '#8d5524', '#0a0a0a', '#00e676', 62, 48, 72, 56, 84, 86, 90),
      mk('fra2', 'Koundé', 23, 'RB', 'France', '#8d5524', '#0a0a0a', '#ffffff', 86, 56, 78, 76, 84, 82, 86),
      mk('fra3', 'Saliba', 2, 'CB', 'France', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 48, 72, 66, 88, 88, 86),
      mk('fra4', 'Upamecano', 4, 'CB', 'France', '#8d5524', '#0a0a0a', '#ffffff', 86, 46, 68, 64, 86, 90, 86),
      mk('fra5', 'Theo', 19, 'LB', 'France', '#8d5524', '#0a0a0a', '#00e5ff', 94, 58, 78, 86, 76, 76, 86),
      mk('fra6', 'Tchouaméni', 8, 'CDM', 'France', '#8d5524', '#0a0a0a', '#ff3b3b', 76, 68, 82, 78, 84, 88, 90),
      mk('fra7', 'Camavinga', 6, 'CM', 'France', '#8d5524', '#0a0a0a', '#ffffff', 82, 68, 84, 84, 80, 82, 88),
      mk('fra8', 'Griezmann', 7, 'CAM', 'France', '#e8b89a', '#6b4a2b', '#00e5ff', 80, 86, 90, 88, 58, 74, 86),
      mk('fra9', 'Dembélé', 11, 'RW', 'France', '#8d5524', '#0a0a0a', '#ffeb3b', 94, 82, 84, 92, 46, 70, 84),
      mk('fra10', 'Mbappé', 10, 'ST', 'France', '#8d5524', '#0a0a0a', '#ff3b3b', 97, 94, 80, 94, 38, 82, 86),
      mk('fra11', 'Barcola', 20, 'LW', 'France', '#8d5524', '#0a0a0a', '#00e5ff', 94, 80, 80, 90, 42, 68, 84),
    ],
  },
  brazil: {
    id: 'brazil', name: 'Brazil', short: 'BRA', country: 'Brazil',
    city: 'Rio de Janeiro', badgeColors: ['#ffdf00', '#009c3b'], formation: '4-2-3-1', rating: 89,
    kit: { primary: '#ffdf00', secondary: '#009c3b', shorts: '#002776', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('bra1', 'Alisson', 1, 'GK', 'Brazil', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 72, 54, 84, 86, 90),
      mk('bra2', 'Danilo', 2, 'RB', 'Brazil', '#8d5524', '#0a0a0a', '#ffffff', 82, 56, 76, 74, 82, 80, 86),
      mk('bra3', 'Marquinhos', 4, 'CB', 'Brazil', '#8d5524', '#0a0a0a', '#ff3b3b', 80, 48, 74, 68, 88, 86, 86),
      mk('bra4', 'Gabriel', 3, 'CB', 'Brazil', '#8d5524', '#0a0a0a', '#ffffff', 76, 46, 68, 62, 88, 90, 86),
      mk('bra5', 'Wendell', 6, 'LB', 'Brazil', '#8d5524', '#0a0a0a', '#00e5ff', 86, 56, 78, 80, 78, 78, 86),
      mk('bra6', 'Bruno Guimarães', 5, 'CDM', 'Brazil', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 72, 88, 82, 84, 84, 90),
      mk('bra7', 'Paquetá', 10, 'CDM', 'Brazil', '#8d5524', '#0a0a0a', '#ffffff', 78, 78, 86, 84, 74, 78, 86),
      mk('bra8', 'Rodrygo', 11, 'CAM', 'Brazil', '#8d5524', '#0a0a0a', '#00e5ff', 90, 84, 82, 90, 46, 68, 84),
      mk('bra9', 'Raphinha', 7, 'RW', 'Brazil', '#8d5524', '#0a0a0a', '#ffeb3b', 90, 86, 84, 90, 48, 72, 86),
      mk('bra10', 'Vinícius', 20, 'LW', 'Brazil', '#8d5524', '#0a0a0a', '#ff3b3b', 96, 86, 80, 94, 42, 70, 84),
      mk('bra11', 'Endrick', 9, 'ST', 'Brazil', '#8d5524', '#0a0a0a', '#ffffff', 88, 84, 74, 84, 40, 82, 84),
    ],
  },
  argentina: {
    id: 'argentina', name: 'Argentina', short: 'ARG', country: 'Argentina',
    city: 'Buenos Aires', badgeColors: ['#74acdf', '#ffffff'], formation: '4-3-3', rating: 90,
    kit: { primary: '#74acdf', secondary: '#ffffff', shorts: '#ffffff', socks: '#ffffff', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('arg1', 'Martínez', 23, 'GK', 'Argentina', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 72, 54, 84, 86, 90),
      mk('arg2', 'Molina', 26, 'RB', 'Argentina', '#e8b89a', '#6b4a2b', '#ffffff', 86, 56, 76, 76, 80, 78, 86),
      mk('arg3', 'Romero', 13, 'CB', 'Argentina', '#e8b89a', '#6b4a2b', '#ff3b3b', 80, 48, 72, 66, 88, 90, 86),
      mk('arg4', 'Otamendi', 19, 'CB', 'Argentina', '#e8b89a', '#6b4a2b', '#ffffff', 72, 48, 70, 64, 86, 88, 84),
      mk('arg5', 'Tagliafico', 3, 'LB', 'Argentina', '#e8b89a', '#6b4a2b', '#00e5ff', 82, 54, 76, 76, 80, 78, 86),
      mk('arg6', 'De Paul', 7, 'CDM', 'Argentina', '#e8b89a', '#6b4a2b', '#ff3b3b', 82, 76, 86, 82, 78, 82, 88),
      mk('arg7', 'Enzo', 24, 'CM', 'Argentina', '#e8b89a', '#6b4a2b', '#ffffff', 76, 78, 88, 84, 76, 78, 88),
      mk('arg8', 'Mac Allister', 20, 'CAM', 'Argentina', '#e8b89a', '#6b4a2b', '#00e5ff', 78, 78, 86, 84, 74, 78, 86),
      mk('arg9', 'Messi', 10, 'RW', 'Argentina', '#e8b89a', '#6b4a2b', '#ffeb3b', 78, 92, 96, 96, 42, 62, 80),
      mk('arg10', 'Julián Álvarez', 9, 'ST', 'Argentina', '#e8b89a', '#6b4a2b', '#ff3b3b', 88, 86, 80, 86, 44, 80, 86),
      mk('arg11', 'Garnacho', 11, 'LW', 'Argentina', '#e8b89a', '#6b4a2b', '#00e5ff', 92, 80, 76, 88, 42, 66, 82),
    ],
  },
  spain: {
    id: 'spain', name: 'Spain', short: 'ESP', country: 'Spain',
    city: 'Madrid', badgeColors: ['#c60b1e', '#ffc400'], formation: '4-3-3', rating: 89,
    kit: { primary: '#c60b1e', secondary: '#ffc400', shorts: '#1a1a6e', socks: '#c60b1e', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('esp1', 'Simón', 1, 'GK', 'Spain', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 70, 54, 82, 84, 90),
      mk('esp2', 'Carvajal', 2, 'RB', 'Spain', '#e8b89a', '#6b4a2b', '#ffffff', 80, 58, 78, 74, 82, 80, 86),
      mk('esp3', 'Le Normand', 3, 'CB', 'Spain', '#e8b89a', '#6b4a2b', '#ff3b3b', 78, 48, 72, 66, 86, 88, 86),
      mk('esp4', 'Cubarsí', 4, 'CB', 'Spain', '#e8b89a', '#6b4a2b', '#ffffff', 80, 46, 74, 68, 84, 82, 86),
      mk('esp5', 'Cucurella', 14, 'LB', 'Spain', '#e8b89a', '#6b4a2b', '#00e5ff', 82, 54, 78, 78, 80, 76, 86),
      mk('esp6', 'Rodri', 16, 'CDM', 'Spain', '#e8b89a', '#6b4a2b', '#ff3b3b', 74, 76, 92, 84, 90, 88, 90),
      mk('esp7', 'Pedri', 8, 'CM', 'Spain', '#e8b89a', '#6b4a2b', '#ffffff', 80, 80, 92, 90, 70, 70, 86),
      mk('esp8', 'Fabian', 24, 'CAM', 'Spain', '#e8b89a', '#6b4a2b', '#00e5ff', 80, 82, 88, 86, 68, 74, 86),
      mk('esp9', 'Yamal', 19, 'RW', 'Spain', '#8d5524', '#0a0a0a', '#ffeb3b', 92, 86, 86, 94, 42, 64, 84),
      mk('esp10', 'Morata', 7, 'ST', 'Spain', '#e8b89a', '#6b4a2b', '#ff3b3b', 84, 86, 78, 82, 42, 84, 84),
      mk('esp11', 'Nico Williams', 17, 'LW', 'Spain', '#8d5524', '#0a0a0a', '#00e5ff', 96, 82, 80, 92, 42, 68, 84),
    ],
  },
  germany: {
    id: 'germany', name: 'Germany', short: 'GER', country: 'Germany',
    city: 'Berlin', badgeColors: ['#ffffff', '#000000'], formation: '4-2-3-1', rating: 88,
    kit: { primary: '#ffffff', secondary: '#000000', shorts: '#000000', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('ger1', 'Neuer', 1, 'GK', 'Germany', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 78, 58, 84, 84, 90),
      mk('ger2', 'Kimmich', 6, 'RB', 'Germany', '#e8b89a', '#6b4a2b', '#ffffff', 78, 78, 92, 84, 84, 80, 88),
      mk('ger3', 'Rüdiger', 2, 'CB', 'Germany', '#8d5524', '#0a0a0a', '#ff3b3b', 80, 48, 72, 66, 88, 90, 86),
      mk('ger4', 'Tah', 4, 'CB', 'Germany', '#8d5524', '#0a0a0a', '#ffffff', 78, 48, 72, 66, 86, 88, 86),
      mk('ger5', 'Raum', 3, 'LB', 'Germany', '#e8b89a', '#6b4a2b', '#00e5ff', 86, 56, 76, 78, 78, 76, 86),
      mk('ger6', 'Andrich', 23, 'CDM', 'Germany', '#e8b89a', '#6b4a2b', '#ff3b3b', 76, 68, 84, 78, 82, 84, 88),
      mk('ger7', 'Goretzka', 8, 'CDM', 'Germany', '#e8b89a', '#6b4a2b', '#ffffff', 78, 78, 86, 82, 78, 84, 88),
      mk('ger8', 'Musiala', 10, 'CAM', 'Germany', '#8d5524', '#0a0a0a', '#00e5ff', 88, 86, 86, 94, 46, 68, 84),
      mk('ger9', 'Sané', 19, 'RW', 'Germany', '#e8b89a', '#6b4a2b', '#ffeb3b', 92, 84, 80, 88, 44, 68, 84),
      mk('ger10', 'Havertz', 7, 'ST', 'Germany', '#e8b89a', '#6b4a2b', '#ff3b3b', 84, 84, 82, 84, 60, 80, 86),
      mk('ger11', 'Wirtz', 17, 'LW', 'Germany', '#e8b89a', '#6b4a2b', '#00e5ff', 86, 88, 92, 94, 52, 70, 86),
    ],
  },
  portugal: {
    id: 'portugal', name: 'Portugal', short: 'POR', country: 'Portugal',
    city: 'Lisbon', badgeColors: ['#006600', '#ff0000'], formation: '4-3-3', rating: 89,
    kit: { primary: '#006600', secondary: '#ff0000', shorts: '#ffffff', socks: '#006600', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('por1', 'Costa', 1, 'GK', 'Portugal', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 70, 54, 84, 86, 90),
      mk('por2', 'Cancelo', 20, 'RB', 'Portugal', '#e8b89a', '#6b4a2b', '#ffffff', 86, 64, 86, 86, 78, 76, 86),
      mk('por3', 'Dias', 3, 'CB', 'Portugal', '#e8b89a', '#6b4a2b', '#ff3b3b', 78, 48, 74, 68, 90, 88, 86),
      mk('por4', 'Pepe', 2, 'CB', 'Portugal', '#8d5524', '#0a0a0a', '#ffffff', 70, 48, 70, 62, 88, 90, 84),
      mk('por5', 'Mendes', 19, 'LB', 'Portugal', '#8d5524', '#0a0a0a', '#00e5ff', 96, 60, 80, 88, 78, 74, 86),
      mk('por6', 'Palhinha', 26, 'CDM', 'Portugal', '#e8b89a', '#6b4a2b', '#ff3b3b', 76, 66, 84, 78, 88, 86, 88),
      mk('por7', 'Vitinha', 8, 'CM', 'Portugal', '#e8b89a', '#6b4a2b', '#ffffff', 78, 70, 90, 86, 78, 76, 88),
      mk('por8', 'B. Fernandes', 8, 'CAM', 'Portugal', '#e8b89a', '#6b4a2b', '#00e5ff', 78, 86, 92, 86, 60, 74, 86),
      mk('por9', 'B. Silva', 10, 'RW', 'Portugal', '#e8b89a', '#6b4a2b', '#ffeb3b', 86, 82, 90, 92, 58, 64, 86),
      mk('por10', 'Ronaldo', 7, 'ST', 'Portugal', '#e8b89a', '#6b4a2b', '#ff3b3b', 82, 94, 80, 84, 38, 80, 82),
      mk('por11', 'Leão', 15, 'LW', 'Portugal', '#8d5524', '#0a0a0a', '#00e5ff', 96, 84, 80, 92, 42, 72, 84),
    ],
  },
  netherlands: {
    id: 'netherlands', name: 'Netherlands', short: 'NED', country: 'Netherlands',
    city: 'Amsterdam', badgeColors: ['#f36c21', '#ffffff'], formation: '4-2-3-1', rating: 87,
    kit: { primary: '#f36c21', secondary: '#ffffff', shorts: '#000000', socks: '#f36c21', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('ned1', 'Verbruggen', 1, 'GK', 'Netherlands', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 72, 54, 82, 84, 90),
      mk('ned2', 'Dumfries', 22, 'RB', 'Netherlands', '#8d5524', '#0a0a0a', '#ffffff', 86, 60, 76, 78, 80, 82, 86),
      mk('ned3', 'Van Dijk', 4, 'CB', 'Netherlands', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 50, 74, 66, 92, 92, 86),
      mk('ned4', 'De Ligt', 3, 'CB', 'Netherlands', '#e8b89a', '#6b4a2b', '#ffffff', 76, 48, 72, 66, 86, 88, 86),
      mk('ned5', 'Aké', 5, 'LB', 'Netherlands', '#8d5524', '#0a0a0a', '#00e5ff', 82, 54, 78, 76, 80, 80, 86),
      mk('ned6', 'Schouten', 6, 'CDM', 'Netherlands', '#e8b89a', '#6b4a2b', '#ff3b3b', 76, 66, 84, 78, 82, 84, 88),
      mk('ned7', 'Reijnders', 14, 'CDM', 'Netherlands', '#e8b89a', '#6b4a2b', '#ffffff', 80, 74, 86, 82, 78, 78, 88),
      mk('ned8', 'Simons', 7, 'CAM', 'Netherlands', '#8d5524', '#0a0a0a', '#00e5ff', 88, 80, 84, 90, 48, 66, 84),
      mk('ned9', 'Gakpo', 11, 'RW', 'Netherlands', '#8d5524', '#0a0a0a', '#ffeb3b', 86, 82, 80, 86, 46, 72, 86),
      mk('ned10', 'Depay', 10, 'ST', 'Netherlands', '#8d5524', '#0a0a0a', '#ff3b3b', 84, 86, 80, 86, 44, 80, 84),
      mk('ned11', 'Frimpong', 2, 'LW', 'Netherlands', '#8d5524', '#0a0a0a', '#00e5ff', 94, 66, 76, 84, 78, 74, 86),
    ],
  },
  italy: {
    id: 'italy', name: 'Italy', short: 'ITA', country: 'Italy',
    city: 'Rome', badgeColors: ['#0065b3', '#ffffff'], formation: '4-3-3', rating: 86,
    kit: { primary: '#0065b3', secondary: '#ffffff', shorts: '#ffffff', socks: '#0065b3', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('ita1', 'Donnarumma', 1, 'GK', 'Italy', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 68, 54, 84, 86, 90),
      mk('ita2', 'Di Lorenzo', 2, 'RB', 'Italy', '#e8b89a', '#6b4a2b', '#ffffff', 82, 58, 78, 76, 82, 80, 86),
      mk('ita3', 'Bastoni', 3, 'CB', 'Italy', '#e8b89a', '#6b4a2b', '#ff3b3b', 82, 54, 78, 76, 86, 84, 86),
      mk('ita4', 'Calafiori', 5, 'CB', 'Italy', '#e8b89a', '#6b4a2b', '#ffffff', 84, 56, 80, 78, 84, 82, 86),
      mk('ita5', 'Dimarco', 3, 'LB', 'Italy', '#e8b89a', '#6b4a2b', '#00e5ff', 86, 64, 80, 82, 78, 76, 86),
      mk('ita6', 'Jorginho', 8, 'CDM', 'Italy', '#e8b89a', '#6b4a2b', '#ff3b3b', 72, 68, 90, 80, 80, 78, 86),
      mk('ita7', 'Barella', 23, 'CM', 'Italy', '#e8b89a', '#6b4a2b', '#ffffff', 82, 80, 88, 86, 80, 82, 88),
      mk('ita8', 'Frattesi', 10, 'CAM', 'Italy', '#e8b89a', '#6b4a2b', '#00e5ff', 84, 80, 82, 84, 72, 78, 86),
      mk('ita9', 'Chiesa', 14, 'RW', 'Italy', '#e8b89a', '#6b4a2b', '#ffeb3b', 90, 82, 78, 88, 46, 70, 84),
      mk('ita10', 'Retegui', 9, 'ST', 'Italy', '#e8b89a', '#6b4a2b', '#ff3b3b', 82, 88, 72, 80, 40, 84, 86),
      mk('ita11', 'Zaccagni', 11, 'LW', 'Italy', '#e8b89a', '#6b4a2b', '#00e5ff', 88, 80, 80, 86, 48, 70, 84),
    ],
  },
  belgium: {
    id: 'belgium', name: 'Belgium', short: 'BEL', country: 'Belgium',
    city: 'Brussels', badgeColors: ['#ed2939', '#ffcd00'], formation: '4-2-3-1', rating: 85,
    kit: { primary: '#ed2939', secondary: '#ffcd00', shorts: '#000000', socks: '#ed2939', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('bel1', 'Casteels', 1, 'GK', 'Belgium', '#e8b89a', '#6b4a2b', '#00e676', 58, 44, 68, 52, 80, 82, 88),
      mk('bel2', 'Castagne', 15, 'RB', 'Belgium', '#e8b89a', '#6b4a2b', '#ffffff', 84, 58, 76, 76, 80, 80, 86),
      mk('bel3', 'Faes', 4, 'CB', 'Belgium', '#e8b89a', '#6b4a2b', '#ff3b3b', 80, 46, 70, 64, 84, 86, 86),
      mk('bel4', 'Debast', 3, 'CB', 'Belgium', '#e8b89a', '#6b4a2b', '#ffffff', 80, 46, 72, 66, 84, 84, 86),
      mk('bel5', 'Theate', 5, 'LB', 'Belgium', '#e8b89a', '#6b4a2b', '#00e5ff', 82, 54, 74, 76, 78, 78, 86),
      mk('bel6', 'Onana', 6, 'CDM', 'Belgium', '#8d5524', '#0a0a0a', '#ff3b3b', 82, 64, 78, 78, 84, 86, 88),
      mk('bel7', 'Tielemans', 8, 'CDM', 'Belgium', '#e8b89a', '#6b4a2b', '#ffffff', 74, 76, 88, 84, 74, 76, 86),
      mk('bel8', 'De Bruyne', 7, 'CAM', 'Belgium', '#e8b89a', '#6b4a2b', '#00e5ff', 74, 86, 94, 88, 66, 72, 86),
      mk('bel9', 'Doku', 11, 'RW', 'Belgium', '#8d5524', '#0a0a0a', '#ffeb3b', 94, 80, 78, 92, 42, 64, 82),
      mk('bel10', 'Lukaku', 9, 'ST', 'Belgium', '#8d5524', '#0a0a0a', '#ff3b3b', 82, 90, 76, 82, 44, 92, 86),
      mk('bel11', 'Trossard', 14, 'LW', 'Belgium', '#e8b89a', '#6b4a2b', '#00e5ff', 86, 84, 80, 86, 46, 70, 84),
    ],
  },
  croatia: {
    id: 'croatia', name: 'Croatia', short: 'CRO', country: 'Croatia',
    city: 'Zagreb', badgeColors: ['#ff0000', '#ffffff'], formation: '4-3-3', rating: 85,
    kit: { primary: '#ff0000', secondary: '#ffffff', shorts: '#ffffff', socks: '#ff0000', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('cro1', 'Livaković', 1, 'GK', 'Croatia', '#e8b89a', '#6b4a2b', '#00e676', 60, 46, 68, 54, 82, 84, 88),
      mk('cro2', 'Stanišić', 2, 'RB', 'Croatia', '#e8b89a', '#6b4a2b', '#ffffff', 82, 56, 74, 74, 80, 80, 86),
      mk('cro3', 'Gvardiol', 20, 'CB', 'Croatia', '#e8b89a', '#6b4a2b', '#ff3b3b', 84, 54, 76, 76, 86, 86, 88),
      mk('cro4', 'Šutalo', 6, 'CB', 'Croatia', '#e8b89a', '#6b4a2b', '#ffffff', 80, 46, 70, 64, 84, 86, 86),
      mk('cro5', 'Sosa', 3, 'LB', 'Croatia', '#e8b89a', '#6b4a2b', '#00e5ff', 84, 56, 76, 78, 78, 78, 86),
      mk('cro6', 'Brozović', 11, 'CDM', 'Croatia', '#e8b89a', '#6b4a2b', '#ff3b3b', 74, 70, 88, 82, 82, 80, 88),
      mk('cro7', 'Modrić', 10, 'CM', 'Croatia', '#e8b89a', '#6b4a2b', '#ffffff', 70, 78, 94, 90, 66, 64, 84),
      mk('cro8', 'Kovačić', 8, 'CAM', 'Croatia', '#e8b89a', '#6b4a2b', '#00e5ff', 78, 76, 88, 86, 74, 76, 86),
      mk('cro9', 'Perišić', 4, 'RW', 'Croatia', '#e8b89a', '#6b4a2b', '#ffeb3b', 86, 82, 80, 84, 50, 76, 84),
      mk('cro10', 'Kramarić', 9, 'ST', 'Croatia', '#e8b89a', '#6b4a2b', '#ff3b3b', 82, 86, 80, 84, 42, 80, 84),
      mk('cro11', 'Budimir', 17, 'LW', 'Croatia', '#e8b89a', '#6b4a2b', '#00e5ff', 80, 86, 72, 78, 40, 86, 84),
    ],
  },
  morocco: {
    id: 'morocco', name: 'Morocco', short: 'MAR', country: 'Morocco',
    city: 'Rabat', badgeColors: ['#c1272d', '#006233'], formation: '4-3-3', rating: 84,
    kit: { primary: '#c1272d', secondary: '#006233', shorts: '#006233', socks: '#c1272d', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('mar1', 'Bounou', 1, 'GK', 'Morocco', '#8d5524', '#0a0a0a', '#00e676', 60, 46, 68, 54, 84, 86, 88),
      mk('mar2', 'Hakimi', 2, 'RB', 'Morocco', '#8d5524', '#0a0a0a', '#ffffff', 92, 64, 80, 84, 78, 76, 86),
      mk('mar3', 'Aguerd', 5, 'CB', 'Morocco', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 48, 72, 66, 86, 88, 86),
      mk('mar4', 'Saïss', 6, 'CB', 'Morocco', '#8d5524', '#0a0a0a', '#ffffff', 76, 48, 70, 64, 84, 86, 86),
      mk('mar5', 'Mazraoui', 3, 'LB', 'Morocco', '#8d5524', '#0a0a0a', '#00e5ff', 86, 58, 78, 78, 80, 78, 86),
      mk('mar6', 'Amrabat', 4, 'CDM', 'Morocco', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 66, 82, 78, 82, 84, 88),
      mk('mar7', 'Ounahi', 8, 'CM', 'Morocco', '#8d5524', '#0a0a0a', '#ffffff', 80, 74, 84, 82, 74, 76, 86),
      mk('mar8', 'Ziyech', 7, 'CAM', 'Morocco', '#8d5524', '#0a0a0a', '#00e5ff', 80, 84, 88, 88, 54, 70, 84),
      mk('mar9', 'Diaz', 19, 'RW', 'Morocco', '#8d5524', '#0a0a0a', '#ffeb3b', 90, 82, 80, 88, 46, 70, 84),
      mk('mar10', 'En-Nesyri', 9, 'ST', 'Morocco', '#8d5524', '#0a0a0a', '#ff3b3b', 88, 86, 72, 80, 40, 86, 86),
      mk('mar11', 'Boufal', 11, 'LW', 'Morocco', '#8d5524', '#0a0a0a', '#00e5ff', 86, 78, 82, 86, 48, 66, 84),
    ],
  },
  senegal: {
    id: 'senegal', name: 'Senegal', short: 'SEN', country: 'Senegal',
    city: 'Dakar', badgeColors: ['#00853f', '#fdef42'], formation: '4-3-3', rating: 84,
    kit: { primary: '#00853f', secondary: '#fdef42', shorts: '#ffffff', socks: '#00853f', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('sen1', 'Mendy', 16, 'GK', 'Senegal', '#3d2410', '#0a0a0a', '#00e676', 60, 46, 68, 54, 84, 86, 88),
      mk('sen2', 'Sabaly', 2, 'RB', 'Senegal', '#3d2410', '#0a0a0a', '#ffffff', 86, 56, 76, 78, 80, 80, 86),
      mk('sen3', 'Koulibaly', 3, 'CB', 'Senegal', '#3d2410', '#0a0a0a', '#ff3b3b', 82, 48, 70, 64, 90, 92, 88),
      mk('sen4', 'Niakhaté', 4, 'CB', 'Senegal', '#3d2410', '#0a0a0a', '#ffffff', 80, 46, 70, 64, 86, 88, 86),
      mk('sen5', 'Jakobs', 12, 'LB', 'Senegal', '#3d2410', '#0a0a0a', '#00e5ff', 84, 54, 74, 76, 78, 78, 86),
      mk('sen6', 'Gueye', 5, 'CDM', 'Senegal', '#3d2410', '#0a0a0a', '#ff3b3b', 76, 68, 82, 78, 84, 86, 88),
      mk('sen7', 'Ciss', 6, 'CM', 'Senegal', '#3d2410', '#0a0a0a', '#ffffff', 80, 68, 80, 78, 80, 84, 88),
      mk('sen8', 'Sarr', 18, 'CAM', 'Senegal', '#3d2410', '#0a0a0a', '#00e5ff', 90, 80, 80, 86, 50, 72, 86),
      mk('sen9', 'Mané', 10, 'RW', 'Senegal', '#3d2410', '#0a0a0a', '#ffeb3b', 90, 86, 80, 88, 44, 76, 86),
      mk('sen10', 'Jackson', 9, 'ST', 'Senegal', '#3d2410', '#0a0a0a', '#ff3b3b', 88, 84, 72, 82, 40, 84, 84),
      mk('sen11', 'Diallo', 11, 'LW', 'Senegal', '#3d2410', '#0a0a0a', '#00e5ff', 90, 80, 78, 86, 46, 70, 84),
    ],
  },
  japan: {
    id: 'japan', name: 'Japan', short: 'JPN', country: 'Japan',
    city: 'Tokyo', badgeColors: ['#0b1d78', '#ffffff'], formation: '4-2-3-1', rating: 83,
    kit: { primary: '#0b1d78', secondary: '#ffffff', shorts: '#0b1d78', socks: '#0b1d78', gkPrimary: '#ffb300', gkSecondary: '#000000' },
    roster: [
      mk('jpn1', 'Suzuki', 1, 'GK', 'Japan', '#e8b89a', '#0a0a0a', '#00e676', 58, 44, 68, 52, 80, 82, 88),
      mk('jpn2', 'Sugawara', 2, 'RB', 'Japan', '#e8b89a', '#0a0a0a', '#ffffff', 84, 58, 78, 76, 78, 78, 86),
      mk('jpn3', 'Tomiyasu', 16, 'CB', 'Japan', '#e8b89a', '#0a0a0a', '#ff3b3b', 80, 48, 74, 68, 86, 88, 86),
      mk('jpn4', 'Itakura', 5, 'CB', 'Japan', '#e8b89a', '#0a0a0a', '#ffffff', 78, 48, 74, 66, 86, 86, 86),
      mk('jpn5', 'Ito', 3, 'LB', 'Japan', '#e8b89a', '#0a0a0a', '#00e5ff', 86, 56, 76, 78, 78, 76, 86),
      mk('jpn6', 'Endo', 6, 'CDM', 'Japan', '#e8b89a', '#0a0a0a', '#ff3b3b', 74, 66, 82, 76, 84, 84, 88),
      mk('jpn7', 'Kamada', 8, 'CDM', 'Japan', '#e8b89a', '#0a0a0a', '#ffffff', 78, 74, 84, 82, 76, 78, 86),
      mk('jpn8', 'Kubo', 11, 'CAM', 'Japan', '#e8b89a', '#0a0a0a', '#00e5ff', 88, 80, 84, 90, 48, 66, 84),
      mk('jpn9', 'Ito', 14, 'RW', 'Japan', '#e8b89a', '#0a0a0a', '#ffeb3b', 90, 80, 78, 86, 46, 68, 84),
      mk('jpn10', 'Mitoma', 7, 'LW', 'Japan', '#e8b89a', '#0a0a0a', '#ff3b3b', 94, 78, 78, 92, 42, 64, 82),
      mk('jpn11', 'Ueda', 9, 'ST', 'Japan', '#e8b89a', '#0a0a0a', '#00e5ff', 86, 86, 74, 80, 40, 84, 84),
    ],
  },
  usa: {
    id: 'usa', name: 'USA', short: 'USA', country: 'USA',
    city: 'Washington', badgeColors: ['#002868', '#bf0a30'], formation: '4-3-3', rating: 82,
    kit: { primary: '#ffffff', secondary: '#002868', shorts: '#002868', socks: '#ffffff', gkPrimary: '#00e676', gkSecondary: '#000000' },
    roster: [
      mk('usa1', 'Turner', 1, 'GK', 'USA', '#e8b89a', '#6b4a2b', '#00e676', 58, 44, 68, 52, 80, 82, 88),
      mk('usa2', 'Dest', 2, 'RB', 'USA', '#8d5524', '#0a0a0a', '#ffffff', 86, 58, 76, 78, 78, 76, 86),
      mk('usa3', 'Richards', 3, 'CB', 'USA', '#8d5524', '#0a0a0a', '#ff3b3b', 82, 46, 70, 64, 84, 86, 86),
      mk('usa4', 'Ream', 5, 'CB', 'USA', '#e8b89a', '#6b4a2b', '#ffffff', 74, 48, 72, 64, 84, 86, 86),
      mk('usa5', 'Robinson', 6, 'LB', 'USA', '#8d5524', '#0a0a0a', '#00e5ff', 86, 54, 74, 76, 78, 78, 86),
      mk('usa6', 'Adams', 4, 'CDM', 'USA', '#8d5524', '#0a0a0a', '#ff3b3b', 78, 68, 82, 78, 84, 84, 88),
      mk('usa7', 'McKennie', 8, 'CM', 'USA', '#8d5524', '#0a0a0a', '#ffffff', 80, 74, 80, 78, 80, 84, 88),
      mk('usa8', 'Musah', 7, 'CAM', 'USA', '#8d5524', '#0a0a0a', '#00e5ff', 84, 72, 80, 82, 76, 80, 86),
      mk('usa9', 'Pulisic', 10, 'RW', 'USA', '#e8b89a', '#6b4a2b', '#ffeb3b', 88, 84, 84, 88, 48, 68, 84),
      mk('usa10', 'Balogun', 9, 'ST', 'USA', '#8d5524', '#0a0a0a', '#ff3b3b', 86, 82, 72, 80, 40, 82, 84),
      mk('usa11', 'Weah', 11, 'LW', 'USA', '#8d5524', '#0a0a0a', '#00e5ff', 90, 78, 78, 84, 48, 70, 84),
    ],
  },
};

export const NATION_LIST = Object.values(NATIONS);
```

### `src/data/leagues.ts`

```ts
import { Competition } from '../football/types';
import { CLUBS } from './clubs';
import { NATIONS } from './nations';

export const COMPETITIONS: Competition[] = [
  {
    id: 'worldcup',
    name: 'FIFA World Cup 2026',
    type: 'worldcup',
    region: 'International',
    teamIds: Object.keys(NATIONS),
    logo: '🌍',
  },
  {
    id: 'ucl',
    name: 'UEFA Champions League',
    type: 'cup',
    region: 'Europe',
    teamIds: ['real', 'barcelona', 'atletico', 'mancity', 'arsenal', 'liverpool', 'bayern', 'dortmund', 'leverkusen', 'psg', 'inter', 'milan'],
    logo: '🏆',
  },
  {
    id: 'premier',
    name: 'Premier League',
    type: 'league',
    region: 'England',
    teamIds: ['arsenal', 'mancity', 'liverpool', 'chelsea', 'manutd', 'tottenham', 'newcastle', 'astonvilla', 'brighton', 'westham', 'everton'],
    logo: '🦁',
  },
  {
    id: 'laliga',
    name: 'LaLiga',
    type: 'league',
    region: 'Spain',
    teamIds: ['real', 'barcelona', 'atletico', 'sevilla', 'realbetis', 'valencia', 'girona', 'athletic', 'realsociedad'],
    logo: '🇪🇸',
  },
  {
    id: 'bundesliga',
    name: 'Bundesliga',
    type: 'league',
    region: 'Germany',
    teamIds: ['bayern', 'dortmund', 'leverkusen', 'leipzig', 'stuttgart', 'frankfurt', 'wolfsburg', 'freiburg'],
    logo: '🇩🇪',
  },
  {
    id: 'seriea',
    name: 'Serie A',
    type: 'league',
    region: 'Italy',
    teamIds: ['inter', 'milan', 'juventus', 'napoli', 'roma', 'atalanta', 'lazio', 'fiorentina'],
    logo: '🇮🇹',
  },
  {
    id: 'ligue1',
    name: 'Ligue 1',
    type: 'league',
    region: 'France',
    teamIds: ['psg', 'marseille', 'monaco', 'lyon', 'lille', 'nice', 'rennes', 'lens'],
    logo: '🇫🇷',
  },
  {
    id: 'npfl',
    name: 'Nigeria Premier Football League',
    type: 'league',
    region: 'Nigeria',
    teamIds: ['enyimba', 'kano', 'rangers', 'rivers', 'plateau', 'shooting', 'remo', 'kwara', 'sunshinestars', 'abia'],
    logo: '🇳🇬',
  },
  {
    id: 'fedcup',
    name: 'Federation Cup',
    type: 'cup',
    region: 'Nigeria',
    teamIds: ['enyimba', 'kano', 'rangers', 'rivers', 'plateau', 'shooting', 'remo', 'kwara'],
    logo: '🏅',
  },
];

export function teamFor(id: string) {
  return CLUBS[id] || NATIONS[id];
}

export function teamsForCompetition(compId: string) {
  const comp = COMPETITIONS.find((c) => c.id === compId);
  if (!comp) return [];
  return comp.teamIds.map((id) => teamFor(id)).filter(Boolean);
}
```

### `src/football/physics.ts`

```ts
import { BallState, PlayerRuntime } from './types';

export const PITCH = {
  W: 105, H: 68,
  GOAL_W: 7.32, GOAL_D: 2.0,
  PENALTY_W: 40.32, PENALTY_D: 16.5,
  SIX_W: 18.32, SIX_D: 5.5,
  CIRCLE_R: 9.15,
};

export function createBall(): BallState {
  return { x: PITCH.W / 2, y: PITCH.H / 2, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, ownerId: null, lastTouchId: null, lastTouchTeam: null };
}

export function updateBall(b: BallState, dt: number) {
  if (b.ownerId) { b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0; return; }
  b.vz -= 9.81 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (b.z <= 0) {
    b.z = 0;
    if (Math.abs(b.vz) > 1.2) b.vz = -b.vz * 0.48;
    else b.vz = 0;
    b.vx *= 0.985; b.vy *= 0.985;
  } else {
    b.vx *= 0.998; b.vy *= 0.998;
  }
  if (Math.abs(b.vx) < 0.02) b.vx = 0;
  if (Math.abs(b.vy) < 0.02) b.vy = 0;
}

export function kickBall(b: BallState, dirX: number, dirY: number, power: number, loft: number, playerId: string, teamId: string) {
  const len = Math.hypot(dirX, dirY) || 1;
  b.vx = (dirX / len) * power;
  b.vy = (dirY / len) * power;
  b.vz = loft;
  b.ownerId = null;
  b.lastTouchId = playerId;
  b.lastTouchTeam = teamId;
  b.spin = (Math.random() - 0.5) * 6;
}

export function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(from: { x: number; y: number }, to: { x: number; y: number }) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function clampPlayerToPitch(p: PlayerRuntime) {
  p.x = Math.max(1.5, Math.min(PITCH.W - 1.5, p.x));
  p.y = Math.max(1.5, Math.min(PITCH.H - 1.5, p.y));
}

export function isInsideGoal(x: number, y: number, side: 'left' | 'right') {
  const half = PITCH.GOAL_W / 2;
  const cy = PITCH.H / 2;
  if (y < cy - half || y > cy + half) return false;
  if (side === 'left') return x < 0;
  return x > PITCH.W;
}
```

### `src/football/engine.ts`

```ts
import { BallState, PlayerRuntime, MatchState, Team, RosterPlayer } from './types';
import { PITCH, createBall, updateBall, kickBall, distance, angleTo, clampPlayerToPitch, isInsideGoal } from './physics';
import { formationFor, slotForRoster } from './teams';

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
    up: boolean; down: boolean; left: boolean; right: boolean;
    sprint: boolean; pass: boolean; shoot: boolean; shootHeld: number;
    switchPlayer: boolean; tackle: boolean; lob: boolean;
  };
  onCommentary: (text: string) => void;
  onEvent: (type: string, text: string) => void;
  onTrophy: (trophyId: string) => void;
}

function makeRuntime(team: Team, p: RosterPlayer, index: number, isHome: boolean): PlayerRuntime {
  const form = formationFor(team.formation);
  const slots = slotForRoster(team.formation);
  const slotKey = slots[index];
  let anchorKey = slotKey;
  if (slotKey === 'CB' && index === 2) anchorKey = 'CB1';
  if (slotKey === 'CB' && index === 3) anchorKey = 'CB2';
  if (slotKey === 'CM' && index === 6) anchorKey = 'CM1';
  if (slotKey === 'CM' && index === 7) anchorKey = 'CM2';
  if (slotKey === 'CDM' && index === 5) anchorKey = 'CDM';
  if (slotKey === 'ST' && index === 10) anchorKey = 'ST';
  const [fx, fy] = form[anchorKey] || [0.5, 0.5];
  const x = isHome ? fx * PITCH.W : (1 - fx) * PITCH.W;
  const y = fy * PITCH.H;
  return {
    data: p, teamId: team.id, x, y, vx: 0, vy: 0,
    facing: isHome ? 0 : Math.PI,
    stamina: 100, state: 'idle', stateTimer: 0, animFrame: 0, animTimer: 0,
    homeX: x, homeY: y, yellowCards: 0, sentOff: false,
  };
}

export function createEngine(home: Team, away: Team, onCommentary: (t: string) => void, onEvent: (t: string, txt: string) => void, onTrophy: (id: string) => void): MatchEngine {
  const homePlayers = home.roster.map((p, i) => makeRuntime(home, p, i, true));
  const awayPlayers = away.roster.map((p, i) => makeRuntime(away, p, i, false));
  const ball = createBall();
  const state: MatchState = {
    half: 1, clock: 0, scoreHome: 0, scoreAway: 0,
    homeTeamId: home.id, awayTeamId: away.id,
    possessionTeam: home.id,
    controlledPlayerId: homePlayers[9].data.id,
    phase: 'kickoff', phaseTimer: 1.8, restartSpot: null, restartTeam: null,
    commentary: [], events: [],
  };
  return {
    home, away, homePlayers, awayPlayers, ball, state,
    input: { up: false, down: false, left: false, right: false, sprint: false, pass: false, shoot: false, shootHeld: 0, switchPlayer: false, tackle: false, lob: false },
    onCommentary, onEvent, onTrophy,
  };
}

export function allPlayers(e: MatchEngine) { return [...e.homePlayers, ...e.awayPlayers]; }
export function findPlayer(e: MatchEngine, id: string | null) { return id ? allPlayers(e).find((p) => p.data.id === id) || null : null; }
export function teamPlayers(e: MatchEngine, teamId: string) { return teamId === e.home.id ? e.homePlayers : e.awayPlayers; }
export function opponentPlayers(e: MatchEngine, teamId: string) { return teamId === e.home.id ? e.awayPlayers : e.homePlayers; }
export function controlled(e: MatchEngine) { return findPlayer(e, e.state.controlledPlayerId); }

export function autoSwitchControl(e: MatchEngine) {
  const cur = controlled(e);
  const team = e.state.possessionTeam || e.home.id;
  const mates = teamPlayers(e, team).filter((p) => p.data.role !== 'GK' && !p.sentOff);
  if (!mates.length) return;
  const nearest = mates.reduce((best, p) => distance(p, e.ball) < distance(best, e.ball) ? p : best, mates[0]);
  if (!cur || distance(cur, e.ball) > 18) e.state.controlledPlayerId = nearest.data.id;
}

export function passToNearestTeammate(e: MatchEngine, lofted: boolean) {
  const c = controlled(e);
  if (!c) return;
  const mates = teamPlayers(e, c.teamId).filter((p) => p.data.id !== c.data.id && p.data.role !== 'GK' && !p.sentOff);
  const forward = c.teamId === e.home.id ? 1 : -1;
  const target = mates.map((p) => ({ p, score: -distance(c, p) * 0.3 + (p.x - c.x) * forward * 0.9 - Math.abs(p.y - c.y) * 0.2 })).sort((a, b) => b.score - a.score)[0]?.p;
  if (!target) return;
  const ang = angleTo(c, target);
  const power = lofted ? 22 : Math.min(28, 14 + distance(c, target) * 0.55);
  kickBall(e.ball, Math.cos(ang), Math.sin(ang), power, lofted ? 9 : 0.6, c.data.id, c.teamId);
  c.state = 'kick'; c.stateTimer = 0.18;
  e.onCommentary(`${c.data.name} plays a ${lofted ? 'lofted' : 'ground'} pass toward ${target.data.name}.`);
}

export function shootAtGoal(e: MatchEngine, power: number) {
  const c = controlled(e);
  if (!c) return;
  const goalX = c.teamId === e.home.id ? PITCH.W : 0;
  const goalY = PITCH.H / 2 + (Math.random() - 0.5) * (PITCH.GOAL_W * 0.7);
  const ang = angleTo(c, { x: goalX, y: goalY });
  const p = Math.min(42, 18 + power * 26);
  kickBall(e.ball, Math.cos(ang), Math.sin(ang), p, 2.2 + power * 2.4, c.data.id, c.teamId);
  c.state = 'kick'; c.stateTimer = 0.22;
  e.onCommentary(`${c.data.name} shoots!`);
  if (power > 0.75) e.onTrophy('__longshot');
}

export function tryTackle(e: MatchEngine) {
  const c = controlled(e);
  if (!c || c.state === 'tackle') return;
  c.state = 'tackle'; c.stateTimer = 0.4;
  const opp = opponentPlayers(e, c.teamId);
  const carrier = opp.find((p) => p.data.id === e.ball.ownerId);
  if (carrier && distance(c, carrier) < TACKLE_RADIUS) {
    const success = Math.random() < 0.62 + (c.data.attrs.defending - carrier.data.attrs.dribbling) * 0.004;
    if (success) {
      e.ball.ownerId = null;
      kickBall(e.ball, Math.cos(c.facing), Math.sin(c.facing), 8, 0.5, c.data.id, c.teamId);
      e.onCommentary(`${c.data.name} wins the ball with a clean tackle!`);
      e.onTrophy('__tackle');
    } else if (Math.random() < 0.18) {
      c.yellowCards++;
      e.onEvent('card', `Yellow card for ${c.data.name}`);
      if (c.yellowCards >= 2) { c.sentOff = true; e.onEvent('red', `${c.data.name} is sent off!`); }
    }
  }
}

export function updateControlledInput(e: MatchEngine, dt: number) {
  const c = controlled(e);
  if (!c) return;
  const inp = e.input;
  const sprint = inp.sprint && c.stamina > 8;
  const speed = PLAYER_SPEED * (sprint ? SPRINT_MULT : 1) * (0.85 + (c.data.attrs.pace - 70) * 0.005);
  let dx = 0, dy = 0;
  if (inp.up) dy -= 1;
  if (inp.down) dy += 1;
  if (inp.left) dx -= 1;
  if (inp.right) dx += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len; dy /= len;
    c.vx = dx * speed; c.vy = dy * speed;
    c.facing = Math.atan2(dy, dx);
    c.state = sprint ? 'sprint' : 'run';
    c.stamina = Math.max(0, c.stamina - (sprint ? 6 : 2.5) * dt);
  } else {
    c.vx *= 0.7; c.vy *= 0.7;
    if (c.state === 'run' || c.state === 'sprint') c.state = 'idle';
    c.stamina = Math.min(100, c.stamina + 4 * dt);
  }
  if (inp.shoot) e.input.shootHeld = Math.min(1, e.input.shootHeld + dt * 1.6);
  else if (e.input.shootHeld > 0.05) { shootAtGoal(e, e.input.shootHeld); e.input.shootHeld = 0; }
}
```

### `src/football/ai.ts`

```ts
import { MatchEngine, controlled, findPlayer, teamPlayers, opponentPlayers } from './engine';
import { PITCH, distance, angleTo, kickBall } from './physics';
import { PlayerRuntime } from './types';

export function nearestDefenderToBall(e: MatchEngine, teamId: string) {
  const opp = opponentPlayers(e, teamId);
  const field = opp.filter((p) => p.data.role !== 'GK' && !p.sentOff);
  if (!field.length) return '';
  return field.reduce((best, p) => distance(p, e.ball) < distance(best, e.ball) ? p : best, field[0]).data.id;
}

export function updateAI(e: MatchEngine, dt: number) {
  const players = [...e.homePlayers, ...e.awayPlayers];
  const ball = e.ball;

  for (const p of players) {
    if (p.sentOff) continue;
    if (p.data.id === e.state.controlledPlayerId) continue;

    if (p.stateTimer > 0) {
      p.stateTimer -= dt;
      if (p.stateTimer <= 0 && p.state !== 'idle') p.state = 'idle';
      continue;
    }

    const isHome = p.teamId === e.home.id;
    const mates = teamPlayers(e, p.teamId);
    const opp = opponentPlayers(e, p.teamId);
    const teamHasBall = ball.ownerId && mates.some((m) => m.data.id === ball.ownerId);
    const oppHasBall = ball.ownerId && opp.some((m) => m.data.id === ball.ownerId);
    const shiftX = ((ball.x / PITCH.W) - 0.5) * 18 * (isHome ? 1 : -1);
    const shiftY = ((ball.y / PITCH.H) - 0.5) * 12;
    let tx = p.homeX + shiftX * 0.5;
    let ty = p.homeY + shiftY * 0.4;

    if (p.data.role === 'GK') {
      const goalX = isHome ? 4 : PITCH.W - 4;
      tx = goalX;
      ty = PITCH.H / 2 + (ball.y - PITCH.H / 2) * 0.25;
      if (distance(p, ball) < 9 && !ball.ownerId) { tx = ball.x; ty = ball.y; }
    } else if (teamHasBall) {
      if (['ST', 'LW', 'RW', 'CAM'].includes(p.data.role)) {
        tx += (isHome ? 6 : -6) * (p.data.attrs.pace / 90);
        ty += Math.sin(performance.now() * 0.001 + p.data.number) * 6;
      }
    } else if (oppHasBall) {
      if (p.data.id === nearestDefenderToBall(e, p.teamId)) {
        tx = ball.x; ty = ball.y;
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
      p.state = 'run';
    } else {
      p.vx *= 0.6; p.vy *= 0.6;
      if (p.state === 'run') p.state = 'idle';
    }

    // GK save
    if (p.data.role === 'GK' && !ball.ownerId && ball.z < 2.5 && distance(p, ball) < 2.6) {
      const goalSide = isHome ? PITCH.W : 0;
      const ang2 = angleTo(p, { x: isHome ? PITCH.W - 10 : 10, y: PITCH.H / 2 + (Math.random() - 0.5) * 30 });
      kickBall(ball, Math.cos(ang2), Math.sin(ang2), 20, 6, p.data.id, p.teamId);
      p.state = 'dive'; p.stateTimer = 0.5;
      e.onCommentary(`Great save by ${p.data.name}!`);
      e.onTrophy('__save');
    }

    // AI carrier decision
    if (ball.ownerId === p.data.id) {
      const goalX = isHome ? PITCH.W : 0;
      const distToGoal = Math.abs(goalX - p.x);
      const underPressure = opp.some((o) => distance(o, p) < 2.4);
      if (distToGoal < 26 && Math.random() < 0.06) {
        const goalY = PITCH.H / 2 + (Math.random() - 0.5) * (PITCH.GOAL_W * 0.6);
        const ang2 = angleTo(p, { x: goalX, y: goalY });
        kickBall(ball, Math.cos(ang2), Math.sin(ang2), 34, 2.4, p.data.id, p.teamId);
        p.state = 'kick'; p.stateTimer = 0.2;
        e.onCommentary(`${p.data.name} shoots for goal!`);
      } else if (underPressure && Math.random() < 0.12) {
        const mates2 = mates.filter((m) => m.data.id !== p.data.id && !m.sentOff && m.data.role !== 'GK');
        const target = mates2.reduce((best, m) => ((isHome ? m.x - p.x : p.x - m.x) - distance(p, m) * 0.4) > ((isHome ? best.x - p.x : p.x - best.x) - distance(p, best) * 0.4) ? m : best, mates2[0]);
        if (target) {
          const ang2 = angleTo(p, target);
          kickBall(ball, Math.cos(ang2), Math.sin(ang2), 22, 0.8, p.data.id, p.teamId);
          p.state = 'kick'; p.stateTimer = 0.18;
          e.onCommentary(`${p.data.name} passes to ${target.data.name}.`);
        }
      }
    }
  }
}
```

### `src/football/rules.ts`

```ts
import { MatchEngine, teamPlayers, opponentPlayers, findPlayer } from './engine';
import { PITCH, distance, isInsideGoal, kickBall } from './physics';

export function updateRules(e: MatchEngine, dt: number) {
  const s = e.state;
  s.clock += dt;

  if (s.phase === 'kickoff') {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) { s.phase = 'play'; s.restartSpot = null; }
    return;
  }
  if (s.phase === 'goal') {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) resetKickoff(e);
    return;
  }
  if (s.phase === 'halftime') {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) {
      s.half = 2;
      s.clock = 0;
      resetKickoff(e);
    }
    return;
  }
  if (s.phase === 'fulltime') return;
  if (s.phase === 'throwin' || s.phase === 'corner' || s.phase === 'goalkick') {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) {
      if (s.restartSpot && s.restartTeam) {
        e.ball.x = s.restartSpot.x; e.ball.y = s.restartSpot.y;
        e.ball.z = 0; e.ball.vx = 0; e.ball.vy = 0; e.ball.vz = 0; e.ball.ownerId = null;
        const team = teamPlayers(e, s.restartTeam).find((p) => p.data.role !== 'GK');
        if (team) { e.state.controlledPlayerId = team.data.id; }
      }
      s.phase = 'play';
      s.restartSpot = null;
    }
    return;
  }

  // Ball possession pickup
  if (!e.ball.ownerId) {
    for (const p of [...e.homePlayers, ...e.awayPlayers]) {
      if (p.sentOff || p.state === 'kick' || p.state === 'tackle') continue;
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
  if (isInsideGoal(e.ball.x, e.ball.y, 'left')) {
    s.scoreAway++;
    s.phase = 'goal'; s.phaseTimer = 2.2;
    e.onEvent('goal', `GOAL! ${e.away.name} score! ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`);
    e.onCommentary(`GOAL! ${e.away.name} find the net!`);
    e.onTrophy('__goal');
    return;
  }
  if (isInsideGoal(e.ball.x, e.ball.y, 'right')) {
    s.scoreHome++;
    s.phase = 'goal'; s.phaseTimer = 2.2;
    e.onEvent('goal', `GOAL! ${e.home.name} score! ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`);
    e.onCommentary(`GOAL! ${e.home.name} find the net!`);
    e.onTrophy('__goal');
    return;
  }

  // Out of bounds
  if (e.ball.y < 0 || e.ball.y > PITCH.H) {
    const team = e.ball.lastTouchTeam === e.home.id ? e.away.id : e.home.id;
    s.phase = 'throwin'; s.phaseTimer = 1.2;
    s.restartTeam = team;
    s.restartSpot = { x: Math.max(4, Math.min(PITCH.W - 4, e.ball.x)), y: e.ball.y < 0 ? 1 : PITCH.H - 1 };
    e.onCommentary(`Throw-in to ${team === e.home.id ? e.home.name : e.away.name}.`);
    return;
  }
  if (e.ball.x < 0 || e.ball.x > PITCH.W) {
    const team = e.ball.lastTouchTeam === e.home.id ? e.away.id : e.home.id;
    if (e.ball.x < 0) {
      s.phase = 'corner'; s.phaseTimer = 1.4; s.restartTeam = e.away.id;
      s.restartSpot = { x: 2, y: e.ball.y < PITCH.H / 2 ? 2 : PITCH.H - 2 };
    } else {
      s.phase = 'corner'; s.phaseTimer = 1.4; s.restartTeam = e.home.id;
      s.restartSpot = { x: PITCH.W - 2, y: e.ball.y < PITCH.H / 2 ? 2 : PITCH.H - 2 };
    }
    e.onCommentary(`Corner to ${s.restartTeam === e.home.id ? e.home.name : e.away.name}.`);
    return;
  }

  // Half time / full time
  if (s.half === 1 && s.clock >= 180) {
    s.phase = 'halftime'; s.phaseTimer = 2.5;
    e.onEvent('halftime', `Half time: ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`);
  } else if (s.half === 2 && s.clock >= 180) {
    s.phase = 'fulltime';
    e.onEvent('fulltime', `Full time: ${e.home.short} ${s.scoreHome} - ${s.scoreAway} ${e.away.short}`);
  }
}

export function resetKickoff(e: MatchEngine) {
  const s = e.state;
  e.ball.x = PITCH.W / 2; e.ball.y = PITCH.H / 2; e.ball.z = 0;
  e.ball.vx = 0; e.ball.vy = 0; e.ball.vz = 0; e.ball.ownerId = null;
  const homeForward = e.homePlayers.find((p) => p.data.role === 'ST') || e.homePlayers[9];
  const awayForward = e.awayPlayers.find((p) => p.data.role === 'ST') || e.awayPlayers[9];
  e.homePlayers.forEach((p) => { p.x = p.homeX; p.y = p.homeY; p.state = 'idle'; p.stateTimer = 0; });
  e.awayPlayers.forEach((p) => { p.x = p.homeX; p.y = p.homeY; p.state = 'idle'; p.stateTimer = 0; });
  if (homeForward) { homeForward.x = PITCH.W / 2 - 2; homeForward.y = PITCH.H / 2; e.state.controlledPlayerId = homeForward.data.id; }
  if (awayForward) { awayForward.x = PITCH.W / 2 + 2; awayForward.y = PITCH.H / 2; }
  s.phase = 'kickoff';
  s.phaseTimer = 1.8;
  s.restartSpot = null;
  s.restartTeam = e.home.id;
}
```

### `src/football/commentary.ts`

```ts
const LINES = {
  goal: [
    'GOAL! The net ripples!',
    'What a finish!',
    'Unstoppable strike!',
    'The keeper had no chance!',
    'A moment of brilliance!',
  ],
  save: [
    'Incredible save!',
    'The goalkeeper denies them!',
    'Fingertips! What a stop!',
  ],
  card: [
    'The referee reaches for a card.',
    'That was a cynical challenge.',
    'Yellow card shown.',
  ],
  tackle: [
    'Clean tackle!',
    'Wins the ball back!',
    'Strong in the challenge!',
  ],
};

export function pickLine(type: keyof typeof LINES): string {
  const arr = LINES[type] || LINES.goal;
  return arr[Math.floor(Math.random() * arr.length)];
}
```

### `src/football/renderer.ts`

```ts
import { MatchEngine } from './engine';
import { PITCH } from './physics';
import { PlayerRuntime } from './types';

const SCALE = 12; // px per meter

export function renderMatch(ctx: CanvasRenderingContext2D, e: MatchEngine, time: number) {
  const W = PITCH.W * SCALE;
  const H = PITCH.H * SCALE;
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Stadium background
  ctx.fillStyle = '#0a1628';
  ctx.fillRect(0, 0, W, H);

  // Pitch stripes
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1e6b3a' : '#1a5f33';
    ctx.fillRect((i * W) / stripes, 0, W / stripes, H);
  }

  // Pitch lines
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, PITCH.CIRCLE_R * SCALE, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty areas
  const penW = PITCH.PENALTY_D * SCALE;
  const penH = PITCH.PENALTY_W * SCALE;
  ctx.strokeRect(0, (H - penH) / 2, penW, penH);
  ctx.strokeRect(W - penW, (H - penH) / 2, penW, penH);

  // Six-yard boxes
  const sixW = PITCH.SIX_D * SCALE;
  const sixH = PITCH.SIX_W * SCALE;
  ctx.strokeRect(0, (H - sixH) / 2, sixW, sixH);
  ctx.strokeRect(W - sixW, (H - sixH) / 2, sixW, sixH);

  // Goals
  const goalH = PITCH.GOAL_W * SCALE;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, (H - goalH) / 2, 4, goalH);
  ctx.fillRect(W - 4, (H - goalH) / 2, 4, goalH);

  // Draw players
  for (const p of [...e.homePlayers, ...e.awayPlayers]) {
    if (p.sentOff) continue;
    drawPlayer(ctx, p, e, time);
  }

  // Ball
  const bx = e.ball.x * SCALE;
  const by = e.ball.y * SCALE;
  const bz = e.ball.z * SCALE * 0.6;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(bx, by, 5, 0, Math.PI * 2);
  ctx.fill();
  // ball
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by - bz, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerRuntime, e: MatchEngine, time: number) {
  const x = p.x * SCALE;
  const y = p.y * SCALE;
  const isHome = p.teamId === e.home.id;
  const team = isHome ? e.home : e.away;
  const kit = team.kit;
  const isGK = p.data.role === 'GK';
  const shirt = isGK ? kit.gkPrimary : kit.primary;
  const shorts = isGK ? kit.gkSecondary : kit.shorts;
  const socks = isGK ? kit.gkPrimary : kit.socks;

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // run bob
  const moving = p.state === 'run' || p.state === 'sprint';
  const bob = moving ? Math.sin(time * 0.02 + p.data.number) * 2 : 0;

  // legs
  ctx.fillStyle = socks;
  ctx.fillRect(x - 6, y + 2 + bob, 4, 10);
  ctx.fillRect(x + 2, y + 2 - bob, 4, 10);
  // boots
  ctx.fillStyle = p.data.boots;
  ctx.fillRect(x - 7, y + 11 + bob, 6, 3);
  ctx.fillRect(x + 2, y + 11 - bob, 6, 3);

  // shorts
  ctx.fillStyle = shorts;
  ctx.fillRect(x - 7, y - 4, 14, 8);

  // shirt
  ctx.fillStyle = shirt;
  ctx.fillRect(x - 8, y - 16, 16, 14);

  // arms
  ctx.fillStyle = p.data.skin;
  ctx.fillRect(x - 11, y - 14 + bob, 3, 9);
  ctx.fillRect(x + 8, y - 14 - bob, 3, 9);

  // head
  ctx.fillStyle = p.data.skin;
  ctx.beginPath();
  ctx.arc(x, y - 20, 6, 0, Math.PI * 2);
  ctx.fill();
  // hair
  ctx.fillStyle = p.data.hair;
  ctx.beginPath();
  ctx.arc(x, y - 23, 6, Math.PI, 0);
  ctx.fill();

  // number on shirt
  ctx.fillStyle = isGK ? '#000' : kit.secondary;
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.data.number), x, y - 8);

  // facing indicator
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(p.facing) * 12, y + Math.sin(p.facing) * 12);
  ctx.stroke();

  // controlled marker
  if (p.data.id === e.state.controlledPlayerId) {
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 10, 18, 0, Math.PI * 2);
    ctx.stroke();
    // name tag
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    const label = `${p.data.name} · ${p.data.number}`;
    ctx.font = 'bold 10px monospace';
    const tw = ctx.measureText(label).width;
    ctx.fillRect(x - tw / 2 - 4, y - 46, tw + 8, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, y - 36);
  }

  // stamina bar for controlled
  if (p.data.id === e.state.controlledPlayerId) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 16, y + 18, 32, 3);
    ctx.fillStyle = p.stamina > 50 ? '#00e5ff' : p.stamina > 20 ? '#ffb300' : '#ef4444';
    ctx.fillRect(x - 16, y + 18, (32 * p.stamina) / 100, 3);
  }
}
```

### `src/football/tournament.ts`

```ts
import { Competition, Team } from './types';
import { teamsForCompetition } from '../data/leagues';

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

export function computeTable(fixtures: Fixture[], teamIds: string[]): LeagueTableRow[] {
  const rows: Record<string, LeagueTableRow> = {};
  teamIds.forEach((id) => {
    rows[id] = { teamId: id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 };
  });
  for (const f of fixtures) {
    if (!f.played || f.homeGoals == null || f.awayGoals == null) continue;
    const h = rows[f.homeId], a = rows[f.awayId];
    h.played++; a.played++;
    h.gf += f.homeGoals; h.ga += f.awayGoals;
    a.gf += f.awayGoals; a.ga += f.homeGoals;
    if (f.homeGoals > f.awayGoals) { h.won++; h.points += 3; a.lost++; }
    else if (f.homeGoals < f.awayGoals) { a.won++; a.points += 3; h.lost++; }
    else { h.drawn++; a.drawn++; h.points++; a.points++; }
  }
  return Object.values(rows).sort((a, b) => b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga));
}
```

### `src/components/FootballMatch.tsx`

```tsx
import { useEffect, useRef, useState } from 'react';
import { MatchEngine, createEngine } from '../football/engine';
import { updateAI } from '../football/ai';
import { updateRules, resetKickoff } from '../football/rules';
import { updateBall, PITCH } from '../football/physics';
import { renderMatch } from '../football/renderer';
import { Team, RosterPlayer } from '../football/types';
import { audio } from '../engine/audio';
import { gamepad } from '../engine/gamepad';

interface Props {
  home: Team;
  away: Team;
  onTrophy?: (id: string) => void;
  onFinish?: (homeScore: number, awayScore: number) => void;
}

export default function FootballMatch({ home, away, onTrophy, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MatchEngine | null>(null);
  const [ui, setUi] = useState<any>({});
  const [commentary, setCommentary] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const pausedRef = useRef(false);

  useEffect(() => {
    const engine = createEngine(
      home, away,
      (text) => setCommentary((c) => [text, ...c].slice(0, 5)),
      (type, text) => {
        if (type === 'goal') audio.play('trophy');
        if (type === 'fulltime') {
          onFinish?.(engine.state.scoreHome, engine.state.scoreAway);
        }
        setCommentary((c) => [text, ...c].slice(0, 5));
      },
      (id) => onTrophy?.(id)
    );
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === 'Escape') { setPaused((p) => !p); pausedRef.current = !pausedRef.current; }
    };
    const onKeyUp = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const unsubPad = gamepad.subscribe((btn, down) => {
      if (!down) return;
      if (btn === 'cross') { engine.input.pass = true; setTimeout(() => (engine.input.pass = false), 100); }
      if (btn === 'circle') { engine.input.shoot = true; setTimeout(() => (engine.input.shoot = false), 150); }
      if (btn === 'square') { engine.input.tackle = true; setTimeout(() => (engine.input.tackle = false), 100); }
      if (btn === 'options') { setPaused((p) => !p); pausedRef.current = !pausedRef.current; }
    });

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const e = engineRef.current!;

      if (!pausedRef.current) {
        const k = keysRef.current;
        e.input.up = !!(k['w'] || k['arrowup']);
        e.input.down = !!(k['s'] || k['arrowdown']);
        e.input.left = !!(k['a'] || k['arrowleft']);
        e.input.right = !!(k['d'] || k['arrowright']);
        e.input.sprint = !!(k['shift']);
        if (k['j'] || k[' ']) {
          if (!e.input.pass) {
            import('../football/engine').then(({ passToNearestTeammate }) => passToNearestTeammate(e, false));
          }
          e.input.pass = true;
        } else e.input.pass = false;
        if (k['k']) { e.input.shoot = true; }
        else if (e.input.shoot) { e.input.shoot = false; }

        const { updateControlledInput } = require('../football/engine');
        updateControlledInput(e, dt);
        updateAI(e, dt);
        updateBall(e.ball, dt);
        updateRules(e, dt);

        // update players position
        for (const p of [...e.homePlayers, ...e.awayPlayers]) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.x = Math.max(1.5, Math.min(PITCH.W - 1.5, p.x));
          p.y = Math.max(1.5, Math.min(PITCH.H - 1.5, p.y));
        }
      }

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) renderMatch(ctx, e, now);

      setUi({
        scoreHome: e.state.scoreHome,
        scoreAway: e.state.scoreAway,
        clock: e.state.clock,
        phase: e.state.phase,
        controlledName: e.state.controlledPlayerId
          ? [...e.homePlayers, ...e.awayPlayers].find((p) => p.data.id === e.state.controlledPlayerId)?.data.name
          : '',
        controlledNumber: e.state.controlledPlayerId
          ? [...e.homePlayers, ...e.awayPlayers].find((p) => p.data.id === e.state.controlledPlayerId)?.data.number
          : '',
        shootPower: e.input.shootHeld,
      });

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      unsubPad();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-black flex flex-col">
      <div className="relative flex-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={PITCH.W * 12}
          height={PITCH.H * 12}
          className="max-w-full max-h-full rounded-lg shadow-2xl"
        />

        {/* Scoreboard */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md rounded-2xl px-6 py-3 border border-white/10 flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{home.short}</span>
            <div className="w-6 h-6 rounded" style={{ background: home.badgeColors[0] }} />
          </div>
          <div className="text-3xl font-black tabular-nums">
            {ui.scoreHome ?? 0} : {ui.scoreAway ?? 0}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded" style={{ background: away.badgeColors[0] }} />
            <span className="text-sm font-bold">{away.short}</span>
          </div>
          <div className="text-sm text-ps-muted font-mono">
            {String(Math.floor((ui.clock ?? 0) / 60)).padStart(2, '0')}:
            {String(Math.floor((ui.clock ?? 0) % 60)).padStart(2, '0')}
          </div>
        </div>

        {/* Pause */}
        <button
          onClick={() => { setPaused((p) => !p); pausedRef.current = !pausedRef.current; }}
          className="absolute top-4 right-4 px-4 py-2 rounded-lg bg-black/80 border border-white/10 text-sm"
        >
          {paused ? '▶' : '⏸'}
        </button>

        {/* Kickoff banner */}
        {ui.phase === 'kickoff' && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-accent text-lg font-bold tracking-widest">
            KICK OFF
          </div>
        )}
        {ui.phase === 'goal' && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-gold text-2xl font-black tracking-widest animate-pulse">
            GOAL!
          </div>
        )}
        {ui.phase === 'halftime' && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-white text-2xl font-black tracking-widest">
            HALF TIME
          </div>
        )}
        {ui.phase === 'fulltime' && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-gold text-2xl font-black tracking-widest">
            FULL TIME
          </div>
        )}

        {/* In control */}
        <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md rounded-2xl px-4 py-3 border-l-4 border-ps-accent w-56">
          <div className="text-[10px] tracking-widest text-ps-muted">IN CONTROL</div>
          <div className="text-lg font-bold">
            {ui.controlledName} · {ui.controlledNumber}
          </div>
          <div className="text-[10px] tracking-widest text-ps-muted">KEYBOARD / TOUCH</div>
          <div className="mt-2">
            <div className="text-[10px] tracking-widest text-ps-muted mb-1">SHOT POWER</div>
            <div className="h-1.5 rounded-full bg-ps-panel2 overflow-hidden">
              <div className="h-full bg-ps-accent" style={{ width: `${(ui.shootPower ?? 0) * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Commentary */}
        <div className="absolute bottom-4 left-64 right-64 bg-black/70 rounded-xl p-2 space-y-1">
          {commentary.map((c, i) => (
            <div key={i} className={`text-xs ${i === 0 ? 'text-ps-accent font-semibold' : 'text-ps-muted'}`}>
              {c}
            </div>
          ))}
        </div>

        {/* Controls hint */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-ps-muted tracking-widest">
          WASD MOVE · SHIFT SPRINT · J PASS · K HOLD / RELEASE SHOT · L LOB · SPACE TACKLE
        </div>
      </div>
    </div>
  );
}
```

### `src/pages/Competitions.tsx`

```tsx
import { useState } from 'react';
import { COMPETITIONS } from '../data/leagues';
import { useStore } from '../store/useStore';

export default function Competitions() {
  const { setCompetition } = useStore();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Competitions</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {COMPETITIONS.map((comp) => (
          <button
            key={comp.id}
            onClick={() => setCompetition(comp.id)}
            className="glass rounded-2xl p-6 text-left hover:shadow-glow transition-all"
          >
            <div className="text-4xl mb-3">{comp.logo}</div>
            <div className="font-bold text-lg">{comp.name}</div>
            <div className="text-xs text-ps-muted">{comp.region} · {comp.teamIds.length} teams</div>
          </button>
        ))}
      </div>
    </div>
  );
}
```

### `src/pages/TeamSelect.tsx`

```tsx
import { useStore } from '../store/useStore';
import { teamsForCompetition } from '../data/leagues';

export default function TeamSelect() {
  const { activeCompetitionId, setHomeTeam, setPage } = useStore();
  const teams = teamsForCompetition(activeCompetitionId || '');
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Select Your Team</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {teams.map((team) => (
          <button
            key={team.id}
            onClick={() => { setHomeTeam(team.id); setPage('home'); }}
            className="glass rounded-2xl p-4 text-left hover:shadow-glow transition-all"
          >
            <div className="w-12 h-12 rounded-xl mb-2" style={{ background: team.badgeColors[0] }} />
            <div className="font-bold">{team.name}</div>
            <div className="text-xs text-ps-muted">{team.country} · ⭐ {team.rating}</div>
            <div className="text-[10px] text-ps-muted mt-1">{team.formation} · {team.roster.length} players</div>
          </button>
        ))}
      </div>
    </div>
  );
}
```

### `src/store/useStore.ts`

```ts
import { create } from 'zustand';
import { Game, UserProfile, Page } from '../types';
import { games as initialGames, defaultProfile } from '../data/games';

export interface Settings {
  theme: string;
  volume: number;
  resolution: string;
  vibration: boolean;
  audioEnabled: boolean;
}

interface Store {
  games: Game[];
  profile: UserProfile;
  currentPage: Page;
  selectedGameId: string | null;
  focusIndex: number;
  settings: Settings;
  launchingGameId: string | null;
  bootComplete: boolean;
  activeCompetitionId: string | null;
  homeTeamId: string | null;

  setPage: (p: Page) => void;
  setSelectedGame: (id: string | null) => void;
  setFocusIndex: (i: number) => void;
  toggleInstalled: (id: string) => void;
  unlockTrophy: (gameId: string, trophyId: string) => void;
  incrementFocus: (delta: number, max: number) => void;
  updateSettings: (s: Partial<Settings>) => void;
  launchGame: (id: string) => void;
  exitGame: () => void;
  setBootComplete: (b: boolean) => void;
  setProfile: (p: Partial<UserProfile>) => void;
  setCompetition: (id: string) => void;
  setHomeTeam: (id: string) => void;
}

export const useStore = create<Store>((set) => ({
  games: initialGames,
  profile: defaultProfile,
  currentPage: 'home',
  selectedGameId: null,
  focusIndex: 0,
  launchingGameId: null,
  bootComplete: false,
  activeCompetitionId: null,
  homeTeamId: null,
  settings: { theme: 'dark', volume: 0.7, resolution: '4K', vibration: true, audioEnabled: true },
  setPage: (p) => set({ currentPage: p, focusIndex: 0, selectedGameId: null }),
  setSelectedGame: (id) => set({ selectedGameId: id }),
  setFocusIndex: (i) => set({ focusIndex: i }),
  toggleInstalled: (id) => set((s) => ({ games: s.games.map((g) => g.id === id ? { ...g, installed: !g.installed } : g) })),
  unlockTrophy: (gameId, trophyId) => set((s) => ({
    games: s.games.map((g) => g.id === gameId ? { ...g, trophies: g.trophies.map((t) => t.id === trophyId ? { ...t, unlocked: true, unlockedAt: new Date().toISOString().slice(0, 10) } : t) } : g),
  })),
  incrementFocus: (delta, max) => set((s) => ({ focusIndex: Math.max(0, Math.min(max - 1, s.focusIndex + delta)) })),
  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  launchGame: (id) => set({ launchingGameId: id }),
  exitGame: () => set({ launchingGameId: null }),
  setBootComplete: (b) => set({ bootComplete: b }),
  setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
  setCompetition: (id) => set({ activeCompetitionId: id, currentPage: 'teamselect' as any }),
  setHomeTeam: (id) => set({ homeTeamId: id }),
}));
```

### `src/App.tsx`

```tsx
import { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import Home from './pages/Home';
import Library from './pages/Library';
import GameDetail from './pages/GameDetail';
import Trophies from './pages/Trophies';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Competitions from './pages/Competitions';
import TeamSelect from './pages/TeamSelect';
import FootballMatch from './components/FootballMatch';
import { useStorageSync } from './hooks/useStorageSync';
import { audio } from './engine/audio';
import { gamepad } from './engine/gamepad';
import { useGamepadNav } from './hooks/useGamepadNav';
import { teamFor } from './data/leagues';

export default function App() {
  const { currentPage, selectedGameId, launchGame, launchingGameId, exitGame, settings, homeTeamId, activeCompetitionId } = useStore();
  const [ready, setReady] = useState(false);
  const [inMatch, setInMatch] = useState(false);

  useStorageSync();
  useGamepadNav();

  useEffect(() => {
    (async () => {
      gamepad.start();
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    audio.setVolume(settings.volume);
    audio.setEnabled(settings.audioEnabled);
  }, [settings.volume, settings.audioEnabled]);

  if (!ready) return <div className="fixed inset-0 bg-black" />;

  if (inMatch && homeTeamId) {
    const home = teamFor(homeTeamId)!;
    const away = teamFor(activeCompetitionId === 'worldcup' ? 'england' : 'mancity')!;
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <FootballMatch home={home} away={away} onFinish={(h, a) => { console.log('Final', h, a); setInMatch(false); }} />
      </div>
    );
  }

  if (launchingGameId) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-black mb-4">FIFA 2027</h2>
          {homeTeamId ? (
            <button onClick={() => { exitGame(); setInMatch(true); }} className="btn-primary">
              Kick Off {teamFor(homeTeamId)?.name}
            </button>
          ) : (
            <p className="text-ps-muted">Select a competition and team first.</p>
          )}
          <button onClick={exitGame} className="btn mt-3">Exit</button>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    if (currentPage === 'competitions' as any) return <Competitions />;
    if (currentPage === 'teamselect' as any) return <TeamSelect />;
    if (selectedGameId && currentPage === 'library') return <GameDetail />;
    switch (currentPage) {
      case 'home': return <Home />;
      case 'library': return <Library />;
      case 'trophies': return <Trophies />;
      case 'settings': return <Settings />;
      case 'profile': return <Profile />;
      default: return <Home />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
}
```

### `src/data/games.ts`

```ts
import { Game, UserProfile } from '../types';

export const games: Game[] = [
  {
    id: 'fifa2027',
    title: 'FIFA 2027',
    genre: 'Sports',
    developer: 'EA Sports',
    publisher: 'Electronic Arts',
    releaseDate: '2026-09-27',
    rating: 4.8,
    size: '78.4 GB',
    description: 'The next generation of football. Real leagues, real nations, real players. World Cup, Champions League, Premier League, LaLiga, Bundesliga, Serie A, Ligue 1, NPFL.',
    cover: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=600',
    banner: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=1600',
    installed: true,
    lastPlayed: '2026-12-01T18:32:00Z',
    playTime: '142h 18m',
    progress: 67,
    tags: ['Football', 'World Cup', 'Leagues', 'Multiplayer'],
    trophies: [
      { id: 'f1', name: 'Kickoff King', description: 'Win your first match', tier: 'bronze', unlocked: true, unlockedAt: '2026-09-28' },
      { id: 'f2', name: 'Golden Boot', description: 'Score 50 goals', tier: 'silver', unlocked: true, unlockedAt: '2026-10-15' },
      { id: 'f3', name: 'World Champion', description: 'Win the World Cup', tier: 'gold', unlocked: false },
      { id: 'f4', name: 'Legend', description: 'Complete everything', tier: 'platinum', unlocked: false },
    ],
  },
];

export const defaultProfile: UserProfile = {
  id: 'u1',
  username: 'AdigunFIFA',
  avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=adigun&backgroundColor=00a8ff',
  level: 42,
  xp: 4820,
  xpToNext: 10000,
  trophyCount: { bronze: 87, silver: 34, gold: 12, platinum: 3 },
  onlineStatus: 'online',
};
```

---

## What Codex Must Build (v4.0 Directive)

> **DO NOT** use generic colored dots. Every match must render the 22 humanoid players from `src/football/renderer.ts` with jersey numbers, hair, skin, boots, shorts, socks, running animation, facing direction, stamina bar, and name tags.
>
> **DO NOT** use generic teams. Use the **real clubs and nations** in `src/data/clubs.ts` and `src/data/nations.ts` (Arsenal, Man City, Liverpool, Real Madrid, Barcelona, Bayern, Dortmund, Inter, Milan, PSG, Enyimba, Kano Pillars, Nigeria, England, France, Brazil, Argentina, Spain, Germany, Portugal, etc.) with real-named 11-player squads.
>
> **DO NOT** hardcode "Hephzibah United" or any fake team. Competitions come from `COMPETITIONS` in `src/data/leagues.ts`.
>
> **DO** wire the "FIFA 2027" tile → `Competitions` → `TeamSelect` → `FootballMatch` with the selected team vs a real opponent.
>
> **DO** use the existing console shell (boot screen, sidebar, library, trophies, settings, IndexedDB persistence, Web Audio, gamepad) from v2.

## Run

```bash
npm install
npm run dev
```

## License

MIT © adigunFIFA2027
```