import { create } from "zustand";
import { Game, UserProfile, Page } from "../types";
import { games as initialGames, defaultProfile } from "../data/games";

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
  currentPage: "home",
  selectedGameId: null,
  focusIndex: 0,
  launchingGameId: null,
  bootComplete: false,
  activeCompetitionId: null,
  homeTeamId: null,
  settings: {
    theme: "dark",
    volume: 0.7,
    resolution: "4K",
    vibration: true,
    audioEnabled: true,
  },
  setPage: (p) => set({ currentPage: p, focusIndex: 0, selectedGameId: null }),
  setSelectedGame: (id) => set({ selectedGameId: id }),
  setFocusIndex: (i) => set({ focusIndex: i }),
  toggleInstalled: (id) =>
    set((s) => ({
      games: s.games.map((g) =>
        g.id === id ? { ...g, installed: !g.installed } : g,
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
                  ? {
                      ...t,
                      unlocked: true,
                      unlockedAt: new Date().toISOString().slice(0, 10),
                    }
                  : t,
              ),
            }
          : g,
      ),
    })),
  incrementFocus: (delta, max) =>
    set((s) => ({
      focusIndex: Math.max(0, Math.min(max - 1, s.focusIndex + delta)),
    })),
  updateSettings: (patch) =>
    set((s) => ({ settings: { ...s.settings, ...patch } })),
  launchGame: (id) => set({ launchingGameId: id }),
  exitGame: () => set({ launchingGameId: null }),
  setBootComplete: (b) => set({ bootComplete: b }),
  setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
  setCompetition: (id) =>
    set({ activeCompetitionId: id, currentPage: "teamselect" as any }),
  setHomeTeam: (id) => set({ homeTeamId: id }),
}));
