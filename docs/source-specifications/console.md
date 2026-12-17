# adigunFIFA2027 - Custom PS5-Style Gaming Console UI

## README.md

```markdown
# adigunFIFA2027

A custom PlayStation 5-inspired gaming console user interface built with React, TypeScript, and Tailwind CSS. Features a modern dashboard, game library, trophy system, and controller-style navigation.

## Features

- PS5-style home screen with game tiles
- Game library with filtering and search
- Trophy/achievement system
- Settings menu
- Controller navigation support (keyboard + gamepad)
- User profiles
- Animated transitions
- Dark theme with accent colors

## Prerequisites

- Node.js 18+
- npm 9+ or yarn 1.22+

## Quick Start

```bash
npm create vite@latest adigunfifa2027 -- --template react-ts
cd adigunfifa2027
npm install
npm install -D tailwindcss postcss autoprefixer
npm install react-router-dom zustand framer-motion lucide-react clsx
npx tailwindcss init -p
```

## Project Structure

```
adigunfifa2027/
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── types/
│   │   └── index.ts
│   ├── store/
│   │   └── useStore.ts
│   ├── data/
│   │   └── games.ts
│   ├── hooks/
│   │   ├── useGamepad.ts
│   │   └── useKeyboardNav.ts
│   ├── components/
│   │   ├── Layout.tsx
│   │   ├── Sidebar.tsx
│   │   ├── GameTile.tsx
│   │   ├── GameCard.tsx
│   │   ├── TrophyBadge.tsx
│   │   └── TopBar.tsx
│   └── pages/
│       ├── Home.tsx
│       ├── Library.tsx
│       ├── GameDetail.tsx
│       ├── Trophies.tsx
│       ├── Settings.tsx
│       └── Profile.tsx
```

## File Contents

### `package.json`

```json
{
  "name": "adigunfifa2027",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"
  },
  "dependencies": {
    "clsx": "^2.1.0",
    "framer-motion": "^11.0.8",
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

### `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>adigunFIFA2027</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### `vite.config.ts`

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
});
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### `tsconfig.node.json`

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ps: {
          bg: '#0b0f1a',
          panel: '#111827',
          panel2: '#1a2233',
          accent: '#00a8ff',
          accent2: '#7c3aed',
          text: '#e5e7eb',
          muted: '#94a3b8',
          gold: '#fbbf24',
          silver: '#cbd5e1',
          bronze: '#b45309',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(0,168,255,0.35)',
        glow2: '0 0 40px rgba(124,58,237,0.35)',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 15px rgba(0,168,255,0.4)' },
          '50%': { boxShadow: '0 0 35px rgba(0,168,255,0.8)' },
        },
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
```

### `postcss.config.js`

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html, body, #root {
    height: 100%;
    width: 100%;
    margin: 0;
    padding: 0;
    background: #0b0f1a;
    color: #e5e7eb;
    font-family: Inter, system-ui, sans-serif;
    overflow: hidden;
  }

  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: #111827;
  }
  ::-webkit-scrollbar-thumb {
    background: #1f2a3f;
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #2b3a55;
  }
}

@layer components {
  .glass {
    @apply bg-ps-panel/70 backdrop-blur-xl border border-white/5;
  }
  .tile {
    @apply relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-300
           hover:scale-105 hover:shadow-glow focus:outline-none;
  }
  .tile-focused {
    @apply ring-2 ring-ps-accent scale-105 shadow-glow;
  }
  .btn {
    @apply px-4 py-2 rounded-lg bg-ps-panel2 hover:bg-ps-accent/20 transition-colors
           text-sm font-medium border border-white/5;
  }
  .btn-primary {
    @apply px-5 py-2.5 rounded-lg bg-ps-accent hover:bg-ps-accent/80 transition-all
           text-sm font-semibold text-black shadow-glow;
  }
}
```

### `src/types/index.ts`

```ts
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

export interface Trophy {
  id: string;
  name: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  unlocked: boolean;
  unlockedAt?: string;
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

export type Page = 'home' | 'library' | 'trophies' | 'settings' | 'profile';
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
    description: 'The next generation of football. Experience hyper-realistic gameplay, dynamic weather, and the deepest career mode ever built.',
    cover: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=600',
    banner: 'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=1600',
    installed: true,
    lastPlayed: '2026-12-01T18:32:00Z',
    playTime: '142h 18m',
    progress: 67,
    tags: ['Football', 'Multiplayer', 'Career'],
    trophies: [
      { id: 'f1', name: 'Kickoff King', description: 'Win your first match', tier: 'bronze', unlocked: true, unlockedAt: '2026-09-28' },
      { id: 'f2', name: 'Golden Boot', description: 'Score 50 goals', tier: 'silver', unlocked: true, unlockedAt: '2026-10-15' },
      { id: 'f3', name: 'Champion', description: 'Win the World Cup', tier: 'gold', unlocked: false },
      { id: 'f4', name: 'Legend', description: 'Complete everything', tier: 'platinum', unlocked: false },
    ],
  },
  {
    id: 'spiderman3',
    title: "Spider-Man 3",
    genre: 'Action-Adventure',
    developer: 'Insomniac Games',
    publisher: 'Sony Interactive',
    releaseDate: '2026-06-12',
    rating: 4.9,
    size: '92.1 GB',
    description: 'Swing through a living, breathing New York City as Miles and Peter face their greatest threat yet.',
    cover: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=600',
    banner: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=1600',
    installed: true,
    lastPlayed: '2026-11-28T21:05:00Z',
    playTime: '56h 40m',
    progress: 88,
    tags: ['Open World', 'Story', 'Action'],
    trophies: [
      { id: 's1', name: 'Web Slinger', description: 'Complete tutorial', tier: 'bronze', unlocked: true, unlockedAt: '2026-06-13' },
      { id: 's2', name: 'Heroic', description: 'Save 100 civilians', tier: 'silver', unlocked: true, unlockedAt: '2026-07-01' },
      { id: 's3', name: 'Amazing', description: 'Finish main story', tier: 'gold', unlocked: true, unlockedAt: '2026-08-04' },
      { id: 's4', name: 'Spectacular', description: '100% completion', tier: 'platinum', unlocked: false },
    ],
  },
  {
    id: 'godofwar6',
    title: 'God of War: Ragnarök II',
    genre: 'Action',
    developer: 'Santa Monica Studio',
    publisher: 'Sony Interactive',
    releaseDate: '2026-11-11',
    rating: 4.9,
    size: '88.7 GB',
    description: 'Kratos and Atreus return in an epic Norse saga finale.',
    cover: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600',
    banner: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1600',
    installed: true,
    lastPlayed: '2026-12-02T20:10:00Z',
    playTime: '33h 12m',
    progress: 45,
    tags: ['Story', 'Action', 'Single Player'],
    trophies: [
      { id: 'g1', name: 'Warrior', description: 'Defeat first boss', tier: 'bronze', unlocked: true, unlockedAt: '2026-11-12' },
      { id: 'g2', name: 'Spartan', description: 'Upgrade all weapons', tier: 'silver', unlocked: false },
      { id: 'g3', name: 'God Slayer', description: 'Finish the story', tier: 'gold', unlocked: false },
      { id: 'g4', name: 'Ragnarök', description: '100% completion', tier: 'platinum', unlocked: false },
    ],
  },
  {
    id: 'gt7',
    title: 'Gran Turismo 8',
    genre: 'Racing',
    developer: 'Polyphony Digital',
    publisher: 'Sony Interactive',
    releaseDate: '2026-03-18',
    rating: 4.7,
    size: '110.2 GB',
    description: 'The real driving simulator returns with 500+ cars and 40 tracks.',
    cover: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600',
    banner: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600',
    installed: false,
    tags: ['Racing', 'Simulation', 'Multiplayer'],
    trophies: [
      { id: 't1', name: 'Rookie', description: 'Finish first race', tier: 'bronze', unlocked: false },
      { id: 't2', name: 'Pro', description: 'Win 25 races', tier: 'silver', unlocked: false },
      { id: 't3', name: 'Champion', description: 'Win championship', tier: 'gold', unlocked: false },
      { id: 't4', name: 'Legend', description: 'Complete everything', tier: 'platinum', unlocked: false },
    ],
  },
  {
    id: 'horizon3',
    title: 'Horizon Forbidden West III',
    genre: 'Action RPG',
    developer: 'Guerrilla Games',
    publisher: 'Sony Interactive',
    releaseDate: '2026-08-22',
    rating: 4.8,
    size: '95.3 GB',
    description: 'Aloy ventures further into the unknown in this sprawling open-world epic.',
    cover: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600',
    banner: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1600',
    installed: true,
    lastPlayed: '2026-11-15T17:45:00Z',
    playTime: '88h 05m',
    progress: 72,
    tags: ['Open World', 'RPG', 'Story'],
    trophies: [
      { id: 'h1', name: 'Outcast', description: 'Complete prologue', tier: 'bronze', unlocked: true, unlockedAt: '2026-08-23' },
      { id: 'h2', name: 'Machine Slayer', description: 'Destroy 100 machines', tier: 'silver', unlocked: true, unlockedAt: '2026-09-10' },
      { id: 'h3', name: 'Savior', description: 'Finish main story', tier: 'gold', unlocked: false },
      { id: 'h4', name: 'Aloy', description: '100% completion', tier: 'platinum', unlocked: false },
    ],
  },
  {
    id: 'tlou3',
    title: 'The Last of Us Part III',
    genre: 'Survival',
    developer: 'Naughty Dog',
    publisher: 'Sony Interactive',
    releaseDate: '2027-02-14',
    rating: 4.9,
    size: '82.0 GB',
    description: 'A brutal, beautiful journey through the ruins of America.',
    cover: 'https://images.unsplash.com/photo-1542751110-97427bbecf20?w=600',
    banner: 'https://images.unsplash.com/photo-1542751110-97427bbecf20?w=1600',
    installed: false,
    tags: ['Survival', 'Story', 'Single Player'],
    trophies: [
      { id: 'l1', name: 'Survivor', description: 'Complete prologue', tier: 'bronze', unlocked: false },
      { id: 'l2', name: 'Hunter', description: 'Craft 50 items', tier: 'silver', unlocked: false },
      { id: 'l3', name: 'Endure', description: 'Finish main story', tier: 'gold', unlocked: false },
      { id: 'l4', name: 'Immortal', description: '100% completion', tier: 'platinum', unlocked: false },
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

### `src/store/useStore.ts`

```ts
import { create } from 'zustand';
import { Game, UserProfile, Page } from '../types';
import { games as initialGames, defaultProfile } from '../data/games';

interface Store {
  games: Game[];
  profile: UserProfile;
  currentPage: Page;
  selectedGameId: string | null;
  focusIndex: number;
  setPage: (p: Page) => void;
  setSelectedGame: (id: string | null) => void;
  setFocusIndex: (i: number) => void;
  toggleInstalled: (id: string) => void;
  unlockTrophy: (gameId: string, trophyId: string) => void;
  incrementFocus: (delta: number, max: number) => void;
}

export const useStore = create<Store>((set) => ({
  games: initialGames,
  profile: defaultProfile,
  currentPage: 'home',
  selectedGameId: null,
  focusIndex: 0,
  setPage: (p) => set({ currentPage: p, focusIndex: 0, selectedGameId: null }),
  setSelectedGame: (id) => set({ selectedGameId: id }),
  setFocusIndex: (i) => set({ focusIndex: i }),
  toggleInstalled: (id) =>
    set((s) => ({
      games: s.games.map((g) =>
        g.id === id ? { ...g, installed: !g.installed } : g
      ),
    })),
  unlockTrophy: (gameId, trophyId) =>
    set((s) => ({
      games: s.games.map((g) =>
        g.id === gameId
          ? {
              ...g,
              trophies: g.trophies.map((t) =>
                t.id === trophyId
                  ? { ...t, unlocked: true, unlockedAt: new Date().toISOString().slice(0, 10) }
                  : t
              ),
            }
          : g
      ),
    })),
  incrementFocus: (delta, max) =>
    set((s) => ({
      focusIndex: Math.max(0, Math.min(max - 1, s.focusIndex + delta)),
    })),
}));
```

### `src/hooks/useGamepad.ts`

```ts
import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { Page } from '../types';

export function useGamepad() {
  const { setPage, incrementFocus, setSelectedGame, setFocusIndex, currentPage, games } = useStore();
  const raf = useRef<number>();

  useEffect(() => {
    const poll = () => {
      const pads = navigator.getGamepads?.() || [];
      const pad = pads.find((p) => p && p.connected);
      if (pad) {
        const [a, b, x, y, , , , , , , , , up, down, left, right, , , , , , , , l1, r1] = pad.buttons;
        const [lx, ly] = pad.axes;

        if (up.pressed || ly < -0.5) incrementFocus(-1, 20);
        if (down.pressed || ly > 0.5) incrementFocus(1, 20);
        if (right.pressed || lx > 0.5) incrementFocus(1, 20);
        if (left.pressed || lx < -0.5) incrementFocus(-1, 20);

        if (a.pressed) {
          // Select
        }
        if (b.pressed) {
          // Back
          if (currentPage !== 'home') setPage('home');
        }
        if (r1.pressed) {
          const order: Page[] = ['home', 'library', 'trophies', 'settings', 'profile'];
          const idx = order.indexOf(currentPage);
          setPage(order[(idx + 1) % order.length]);
        }
        if (l1.pressed) {
          const order: Page[] = ['home', 'library', 'trophies', 'settings', 'profile'];
          const idx = order.indexOf(currentPage);
          setPage(order[(idx - 1 + order.length) % order.length]);
        }
      }
      raf.current = requestAnimationFrame(poll);
    };
    raf.current = requestAnimationFrame(poll);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [currentPage, setPage, incrementFocus, setSelectedGame, setFocusIndex, games]);
}
```

### `src/hooks/useKeyboardNav.ts`

```ts
import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { Page } from '../types';

const navOrder: Page[] = ['home', 'library', 'trophies', 'settings', 'profile'];

export function useKeyboardNav() {
  const { setPage, currentPage } = useStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (currentPage !== 'home') setPage('home');
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const idx = navOrder.indexOf(currentPage);
        setPage(navOrder[(idx + (e.shiftKey ? -1 : 1) + navOrder.length) % navOrder.length]);
      }
      if (e.key === '1') setPage('home');
      if (e.key === '2') setPage('library');
      if (e.key === '3') setPage('trophies');
      if (e.key === '4') setPage('settings');
      if (e.key === '5') setPage('profile');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, setPage]);
}
```

### `src/components/Sidebar.tsx`

```tsx
import { Home, Library, Trophy, Settings, User } from 'lucide-react';
import { useStore } from '../store/useStore';
import { Page } from '../types';

const items: { id: Page; label: string; icon: any }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'trophies', label: 'Trophies', icon: Trophy },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { currentPage, setPage } = useStore();
  return (
    <aside className="w-20 h-full glass flex flex-col items-center py-6 gap-2 border-r border-white/5">
      <div className="mb-6 w-12 h-12 rounded-xl bg-gradient-to-br from-ps-accent to-ps-accent2 flex items-center justify-center font-black text-black text-lg animate-pulseGlow">
        A
      </div>
      {items.map(({ id, label, icon: Icon }) => {
        const active = currentPage === id;
        return (
          <button
            key={id}
            onClick={() => setPage(id)}
            className={`group flex flex-col items-center gap-1 w-16 py-2 rounded-xl transition-all ${
              active ? 'bg-ps-accent/20 text-ps-accent' : 'text-ps-muted hover:text-ps-text hover:bg-white/5'
            }`}
          >
            <Icon size={22} />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        );
      })}
    </aside>
  );
}
```

### `src/components/TopBar.tsx`

```tsx
import { Wifi, Battery, Clock, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';

export default function TopBar() {
  const { profile } = useStore();
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="h-16 glass border-b border-white/5 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <span className="text-sm text-ps-muted font-medium">adigunFIFA2027</span>
        <span className="text-xs text-ps-muted">v1.0.0</span>
      </div>
      <div className="flex-1 max-w-md mx-8">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ps-muted" />
          <input
            placeholder="Search games, trophies, friends..."
            className="w-full bg-ps-panel2/60 border border-white/5 rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-ps-muted focus:outline-none focus:ring-2 focus:ring-ps-accent/50"
          />
        </div>
      </div>
      <div className="flex items-center gap-5">
        <Wifi size={18} className="text-ps-accent" />
        <Battery size={18} className="text-ps-accent" />
        <div className="flex items-center gap-2 text-xs text-ps-muted">
          <Clock size={14} />
          <span>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <img src={profile.avatar} alt="avatar" className="w-9 h-9 rounded-full border-2 border-ps-accent" />
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-ps-bg ${
                profile.onlineStatus === 'online' ? 'bg-green-400' : 'bg-gray-500'
              }`}
            />
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-semibold">{profile.username}</div>
            <div className="text-[10px] text-ps-muted">Level {profile.level}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
```

### `src/components/GameTile.tsx`

```tsx
import { motion } from 'framer-motion';
import { Play, Download, Check } from 'lucide-react';
import { Game } from '../types';
import { useStore } from '../store/useStore';

interface Props {
  game: Game;
  index: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function GameTile({ game, index, size = 'md' }: Props) {
  const { setSelectedGame, focusIndex, setFocusIndex, toggleInstalled } = useStore();
  const focused = focusIndex === index;

  const sizeClasses = {
    sm: 'w-40 h-56',
    md: 'w-56 h-80',
    lg: 'w-72 h-96',
  }[size];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onMouseEnter={() => setFocusIndex(index)}
      onClick={() => setSelectedGame(game.id)}
      className={`${sizeClasses} tile group ${focused ? 'tile-focused' : ''}`}
    >
      <img src={game.cover} alt={game.title} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <div className="flex items-center gap-2 mb-1">
          {game.installed ? (
            <span className="text-[10px] px-2 py-0.5 rounded bg-green-500/20 text-green-300 flex items-center gap-1">
              <Check size={10} /> Installed
            </span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded bg-ps-accent/20 text-ps-accent flex items-center gap-1">
              <Download size={10} /> Available
            </span>
          )}
        </div>
        <h3 className="font-bold text-sm truncate">{game.title}</h3>
        <p className="text-[11px] text-ps-muted truncate">{game.genre}</p>
      </div>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleInstalled(game.id);
          }}
          className="p-1.5 rounded-full bg-black/60 hover:bg-ps-accent transition-colors"
          title={game.installed ? 'Uninstall' : 'Install'}
        >
          {game.installed ? <Play size={14} /> : <Download size={14} />}
        </button>
      </div>
    </motion.div>
  );
}
```

### `src/components/GameCard.tsx`

```tsx
import { motion } from 'framer-motion';
import { Play, Star, Clock, HardDrive } from 'lucide-react';
import { Game } from '../types';
import { useStore } from '../store/useStore';

export default function GameCard({ game }: { game: Game }) {
  const { setPage, setSelectedGame, toggleInstalled } = useStore();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl overflow-hidden hover:shadow-glow transition-all"
    >
      <div className="relative h-48">
        <img src={game.banner} alt={game.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ps-panel via-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-black">{game.title}</h2>
            <p className="text-xs text-ps-muted">{game.developer} • {game.publisher}</p>
          </div>
          <div className="flex items-center gap-1 text-ps-gold">
            <Star size={16} fill="currentColor" />
            <span className="text-sm font-semibold">{game.rating}</span>
          </div>
        </div>
      </div>
      <div className="p-4">
        <p className="text-sm text-ps-muted mb-4 line-clamp-2">{game.description}</p>
        <div className="grid grid-cols-3 gap-3 mb-4 text-xs">
          <div className="flex items-center gap-1 text-ps-muted">
            <HardDrive size={14} /> {game.size}
          </div>
          <div className="flex items-center gap-1 text-ps-muted">
            <Clock size={14} /> {game.playTime || '—'}
          </div>
          <div className="flex items-center gap-1 text-ps-muted">
            <Play size={14} /> {game.progress ?? 0}%
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSelectedGame(game.id);
              setPage('home');
            }}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            <Play size={16} />
            {game.installed ? 'Play' : 'Install'}
          </button>
          <button
            onClick={() => toggleInstalled(game.id)}
            className="btn"
          >
            {game.installed ? 'Uninstall' : 'Install'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
```

### `src/components/TrophyBadge.tsx`

```tsx
import { Trophy } from '../types';
import { Lock, Check } from 'lucide-react';

const tierColors = {
  bronze: 'from-orange-700 to-orange-900 text-orange-200',
  silver: 'from-gray-400 to-gray-600 text-gray-100',
  gold: 'from-yellow-400 to-yellow-700 text-yellow-100',
  platinum: 'from-cyan-300 to-purple-500 text-white',
};

export default function TrophyBadge({ trophy }: { trophy: Trophy }) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border ${
        trophy.unlocked
          ? 'bg-gradient-to-r ' + tierColors[trophy.tier] + ' border-white/20'
          : 'bg-ps-panel2 border-white/5 opacity-60'
      }`}
    >
      <div className="w-10 h-10 rounded-full bg-black/40 flex items-center justify-center">
        {trophy.unlocked ? <Trophy size={20} /> : <Lock size={18} />}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">{trophy.name}</span>
          <span className="text-[10px] uppercase tracking-wider opacity-70">{trophy.tier}</span>
        </div>
        <p className="text-xs opacity-80">{trophy.description}</p>
      </div>
      {trophy.unlocked && (
        <div className="flex items-center gap-1 text-xs">
          <Check size={14} />
          <span>{trophy.unlockedAt}</span>
        </div>
      )}
    </div>
  );
}
```

### `src/components/Layout.tsx`

```tsx
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useGamepad } from '../hooks/useGamepad';
import { useKeyboardNav } from '../hooks/useKeyboardNav';

export default function Layout() {
  useGamepad();
  useKeyboardNav();
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gradient-to-br from-ps-bg via-ps-bg to-ps-panel">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

### `src/pages/Home.tsx`

```tsx
import { motion } from 'framer-motion';
import { useStore } from '../store/useStore';
import GameTile from '../components/GameTile';
import { Play, Trophy, Clock, Star } from 'lucide-react';

export default function Home() {
  const { games, profile, setSelectedGame } = useStore();
  const installed = games.filter((g) => g.installed);
  const recent = [...installed].sort(
    (a, b) => new Date(b.lastPlayed || 0).getTime() - new Date(a.lastPlayed || 0).getTime()
  );

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative rounded-3xl overflow-hidden h-72 glass"
      >
        <img
          src="https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=1600"
          alt="hero"
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ps-bg via-ps-bg/60 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-10">
          <span className="text-xs uppercase tracking-widest text-ps-accent mb-2">Continue Playing</span>
          <h1 className="text-5xl font-black mb-2">FIFA 2027</h1>
          <p className="text-sm text-ps-muted max-w-md mb-4">
            Career Mode • Season 2 • Week 14
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedGame('fifa2027')}
              className="btn-primary flex items-center gap-2"
            >
              <Play size={18} /> Launch Game
            </button>
            <button className="btn">View Trophies</button>
          </div>
        </div>
      </motion.section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Games Installed', value: installed.length, icon: Play, color: 'text-ps-accent' },
          { label: 'Trophies', value: profile.trophyCount.bronze + profile.trophyCount.silver + profile.trophyCount.gold, icon: Trophy, color: 'text-ps-gold' },
          { label: 'Play Time', value: '320h', icon: Clock, color: 'text-purple-400' },
          { label: 'Level', value: profile.level, icon: Star, color: 'text-pink-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass rounded-2xl p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-ps-muted">{label}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Recent */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Recently Played</h2>
          <button className="text-xs text-ps-accent hover:underline">View All</button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {recent.map((game, i) => (
            <GameTile key={game.id} game={game} index={i} size="md" />
          ))}
        </div>
      </section>

      {/* All installed */}
      <section>
        <h2 className="text-xl font-bold mb-4">Your Library</h2>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {games.map((game, i) => (
            <GameTile key={game.id} game={game} index={i} size="sm" />
          ))}
        </div>
      </section>
    </div>
  );
}
```

### `src/pages/Library.tsx`

```tsx
import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import GameCard from '../components/GameCard';
import { Filter, Search } from 'lucide-react';

export default function Library() {
  const { games } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'installed' | 'available'>('all');
  const [genre, setGenre] = useState('All');

  const genres = useMemo(() => ['All', ...new Set(games.map((g) => g.genre))], [games]);

  const filtered = games.filter((g) => {
    const matchesQuery = g.title.toLowerCase().includes(query.toLowerCase());
    const matchesFilter =
      filter === 'all' || (filter === 'installed' ? g.installed : !g.installed);
    const matchesGenre = genre === 'All' || g.genre === genre;
    return matchesQuery && matchesFilter && matchesGenre;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black">Library</h1>
        <span className="text-sm text-ps-muted">{filtered.length} games</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ps-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search library..."
            className="w-full bg-ps-panel2/60 border border-white/5 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ps-accent/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-ps-muted" />
          {(['all', 'installed', 'available'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === f ? 'bg-ps-accent text-black' : 'bg-ps-panel2 text-ps-muted hover:text-ps-text'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="bg-ps-panel2/60 border border-white/5 rounded-lg px-3 py-2 text-sm focus:outline-none"
        >
          {genres.map((g) => (
            <option key={g} value={g} className="bg-ps-panel">
              {g}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </div>
  );
}
```

### `src/pages/GameDetail.tsx`

```tsx
import { useStore } from '../store/useStore';
import { Play, Star, Clock, HardDrive, Trophy } from 'lucide-react';
import TrophyBadge from '../components/TrophyBadge';
import { motion } from 'framer-motion';

export default function GameDetail() {
  const { selectedGameId, games, setSelectedGame, toggleInstalled, setPage } = useStore();
  const game = games.find((g) => g.id === selectedGameId);

  if (!game) {
    return (
      <div className="flex items-center justify-center h-full text-ps-muted">
        No game selected. Go to Library.
      </div>
    );
  }

  const unlockedCount = game.trophies.filter((t) => t.unlocked).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="relative rounded-3xl overflow-hidden h-80 glass">
        <img src={game.banner} alt={game.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ps-bg via-ps-bg/50 to-transparent" />
        <div className="absolute bottom-6 left-8 right-8">
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-4xl font-black mb-1">{game.title}</h1>
              <p className="text-sm text-ps-muted">{game.developer} • {game.publisher}</p>
            </div>
            <div className="flex items-center gap-1 text-ps-gold text-lg">
              <Star size={20} fill="currentColor" />
              <span className="font-bold">{game.rating}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <p className="text-ps-text leading-relaxed">{game.description}</p>

          <div className="grid grid-cols-3 gap-4">
            <div className="glass rounded-xl p-4">
              <HardDrive size={18} className="text-ps-accent mb-1" />
              <div className="text-lg font-bold">{game.size}</div>
              <div className="text-xs text-ps-muted">Size</div>
            </div>
            <div className="glass rounded-xl p-4">
              <Clock size={18} className="text-purple-400 mb-1" />
              <div className="text-lg font-bold">{game.playTime || '—'}</div>
              <div className="text-xs text-ps-muted">Play Time</div>
            </div>
            <div className="glass rounded-xl p-4">
              <Trophy size={18} className="text-ps-gold mb-1" />
              <div className="text-lg font-bold">{unlockedCount}/{game.trophies.length}</div>
              <div className="text-xs text-ps-muted">Trophies</div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold mb-3">Trophies</h2>
            <div className="space-y-2">
              {game.trophies.map((t) => (
                <TrophyBadge key={t.id} trophy={t} />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => toggleInstalled(game.id)}
            className="w-full btn-primary flex items-center justify-center gap-2 py-3"
          >
            <Play size={18} />
            {game.installed ? 'Uninstall' : 'Install'}
          </button>
          <div className="glass rounded-2xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ps-muted">Release</span>
              <span>{game.releaseDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ps-muted">Genre</span>
              <span>{game.genre}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ps-muted">Progress</span>
              <span>{game.progress ?? 0}%</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {game.tags.map((t) => (
              <span key={t} className="text-[11px] px-2 py-1 rounded-lg bg-ps-panel2 text-ps-muted">
                {t}
              </span>
            ))}
          </div>
          <button onClick={() => { setSelectedGame(null); setPage('library'); }} className="w-full btn">
            Back to Library
          </button>
        </div>
      </div>
    </motion.div>
  );
}
```

### `src/pages/Trophies.tsx`

```tsx
import { useStore } from '../store/useStore';
import TrophyBadge from '../components/TrophyBadge';
import { Trophy as TrophyIcon } from 'lucide-react';

export default function Trophies() {
  const { games, profile } = useStore();
  const allTrophies = games.flatMap((g) => g.trophies.map((t) => ({ ...t, game: g.title })));
  const unlocked = allTrophies.filter((t) => t.unlocked).length;
  const total = allTrophies.length;

  const counts = {
    bronze: allTrophies.filter((t) => t.tier === 'bronze' && t.unlocked).length,
    silver: allTrophies.filter((t) => t.tier === 'silver' && t.unlocked).length,
    gold: allTrophies.filter((t) => t.tier === 'gold' && t.unlocked).length,
    platinum: allTrophies.filter((t) => t.tier === 'platinum' && t.unlocked).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black">Trophies</h1>
        <span className="text-sm text-ps-muted">{unlocked} / {total} unlocked</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(counts).map(([tier, count]) => (
          <div key={tier} className="glass rounded-2xl p-4 text-center">
            <TrophyIcon
              size={28}
              className={`mx-auto mb-2 ${
                tier === 'platinum' ? 'text-cyan-300' :
                tier === 'gold' ? 'text-ps-gold' :
                tier === 'silver' ? 'text-gray-300' : 'text-orange-600'
              }`}
            />
            <div className="text-2xl font-bold">{count}</div>
            <div className="text-xs uppercase tracking-wider text-ps-muted">{tier}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-xl font-bold mb-3">All Trophies</h2>
        <div className="space-y-2">
          {allTrophies.map((t) => (
            <div key={t.id} className="space-y-1">
              <div className="text-[11px] text-ps-muted px-2">{t.game}</div>
              <TrophyBadge trophy={t} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

### `src/pages/Settings.tsx`

```tsx
import { useState } from 'react';
import { Monitor, Volume2, Gamepad2, Palette, Info } from 'lucide-react';

export default function Settings() {
  const [theme, setTheme] = useState('dark');
  const [volume, setVolume] = useState(70);
  const [resolution, setResolution] = useState('4K');
  const [gamepadVibration, setGamepadVibration] = useState(true);

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-3xl font-black">Settings</h1>

      <section className="glass rounded-2xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Monitor size={18} className="text-ps-accent" /> Display
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm">Resolution</div>
              <div className="text-xs text-ps-muted">Output resolution</div>
            </div>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="bg-ps-panel2 rounded-lg px-3 py-1.5 text-sm"
            >
              {['1080p', '1440p', '4K', '8K'].map((r) => (
                <option key={r} className="bg-ps-panel">{r}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm">Theme</div>
              <div className="text-xs text-ps-muted">Interface color theme</div>
            </div>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="bg-ps-panel2 rounded-lg px-3 py-1.5 text-sm"
            >
              {['dark', 'light', 'midnight', 'ocean'].map((t) => (
                <option key={t} className="bg-ps-panel">{t}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="glass rounded-2xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Volume2 size={18} className="text-ps-accent" /> Audio
        </h2>
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-sm">Master Volume</span>
            <span className="text-sm text-ps-muted">{volume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => setVolume(+e.target.value)}
            className="w-full accent-ps-accent"
          />
        </div>
      </section>

      <section className="glass rounded-2xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Gamepad2 size={18} className="text-ps-accent" /> Controller
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm">Vibration</div>
            <div className="text-xs text-ps-muted">Enable haptic feedback</div>
          </div>
          <button
            onClick={() => setGamepadVibration((v) => !v)}
            className={`w-12 h-6 rounded-full transition-colors relative ${
              gamepadVibration ? 'bg-ps-accent' : 'bg-ps-panel2'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                gamepadVibration ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      <section className="glass rounded-2xl p-6 space-y-2">
        <h2 className="flex items-center gap-2 font-semibold mb-2">
          <Info size={18} className="text-ps-accent" /> System
        </h2>
        <div className="flex justify-between text-sm">
          <span className="text-ps-muted">Version</span>
          <span>adigunFIFA2027 v1.0.0</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-ps-muted">Build</span>
          <span>2027.01.01</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-ps-muted">Storage</span>
          <span>412 GB / 1 TB</span>
        </div>
      </section>
    </div>
  );
}
```

### `src/pages/Profile.tsx`

```tsx
import { useStore } from '../store/useStore';
import { Trophy, Clock, Gamepad2, Star } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
  const { profile, games } = useStore();
  const installed = games.filter((g) => g.installed).length;
  const xpPercent = (profile.xp / profile.xpToNext) * 100;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-8 flex flex-col md:flex-row items-center gap-8"
      >
        <img
          src={profile.avatar}
          alt={profile.username}
          className="w-32 h-32 rounded-full border-4 border-ps-accent shadow-glow"
        />
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-4xl font-black mb-1">{profile.username}</h1>
          <p className="text-sm text-ps-muted mb-4">Level {profile.level} • {profile.onlineStatus}</p>
          <div className="mb-2">
            <div className="flex justify-between text-xs mb-1">
              <span>XP Progress</span>
              <span>{profile.xp} / {profile.xpToNext}</span>
            </div>
            <div className="h-2 rounded-full bg-ps-panel2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-ps-accent to-ps-accent2"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-4">
          <Gamepad2 size={20} className="text-ps-accent mb-2" />
          <div className="text-2xl font-bold">{installed}</div>
          <div className="text-xs text-ps-muted">Games Installed</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <Trophy size={20} className="text-ps-gold mb-2" />
          <div className="text-2xl font-bold">
            {profile.trophyCount.bronze + profile.trophyCount.silver + profile.trophyCount.gold + profile.trophyCount.platinum}
          </div>
          <div className="text-xs text-ps-muted">Total Trophies</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <Clock size={20} className="text-purple-400 mb-2" />
          <div className="text-2xl font-bold">320h</div>
          <div className="text-xs text-ps-muted">Play Time</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <Star size={20} className="text-pink-400 mb-2" />
          <div className="text-2xl font-bold">{profile.level}</div>
          <div className="text-xs text-ps-muted">Level</div>
        </div>
      </div>

      <section className="glass rounded-2xl p-6">
        <h2 className="font-bold mb-4">Trophy Collection</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(profile.trophyCount).map(([tier, count]) => (
            <div key={tier} className="text-center">
              <div
                className={`text-3xl font-black ${
                  tier === 'platinum' ? 'text-cyan-300' :
                  tier === 'gold' ? 'text-ps-gold' :
                  tier === 'silver' ? 'text-gray-300' : 'text-orange-600'
                }`}
              >
                {count}
              </div>
              <div className="text-xs uppercase tracking-wider text-ps-muted">{tier}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
```

### `src/App.tsx`

```tsx
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import Home from './pages/Home';
import Library from './pages/Library';
import GameDetail from './pages/GameDetail';
import Trophies from './pages/Trophies';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

export default function App() {
  const { currentPage, selectedGameId } = useStore();

  useEffect(() => {
    document.title = `adigunFIFA2027 • ${currentPage}`;
  }, [currentPage]);

  const renderPage = () => {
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

  return (
    <Layout>
      {renderPage()}
    </Layout>
  );
}
```

### `src/main.tsx`

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

## Run Instructions

```bash
# 1. Create project
npm create vite@latest adigunfifa2027 -- --template react-ts
cd adigunfifa2027

# 2. Install dependencies
npm install
npm install react-router-dom zustand framer-motion lucide-react clsx
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# 3. Replace all generated files with the code above.
# 4. Delete src/App.css and src/assets/ if present.

# 5. Start dev server
npm run dev
```

Open http://localhost:5173

## Keyboard Controls

| Key | Action |
|-----|--------|
| `1` | Home |
| `2` | Library |
| `3` | Trophies |
| `4` | Settings |
| `5` | Profile |
| `Tab` / `Shift+Tab` | Cycle pages |
| `Esc` | Back to Home |

## Gamepad Controls

| Button | Action |
|--------|--------|
| D-Pad / Left Stick | Navigate tiles |
| B / Circle | Back |
| L1 / R1 | Switch pages |

## Build for Production

```bash
npm run build
npm run preview
```

## License

MIT © adigunFIFA2027
```