import { create } from "zustand";
import { UCLState } from "../ucl/types";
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
} from "../ucl/engine";
import { TEAMS_BY_ID } from "../ucl/teams";
import { computeTable } from "../ucl/table";
import { simulateMatch } from "../ucl/simulate";

interface UCLStore {
  state: UCLState | null;
  startCompetition: (userTeamId: string) => void;
  playUserMatch: (
    matchday: number,
    homeGoals: number,
    awayGoals: number,
  ) => void;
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
      f.id === userFixture.id
        ? { ...f, homeGoals, awayGoals, played: true, isUserMatch: true }
        : f,
    );
    const next = {
      ...s,
      fixtures,
      table: computeTable(fixtures),
      userMatchPlayed: { ...s.userMatchPlayed, [matchday]: true },
    };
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
        const res = simulateMatch(
          home.rating,
          away.rating,
          home.coefficient,
          away.coefficient,
        );
        return {
          ...f,
          homeGoals: res.homeGoals,
          awayGoals: res.awayGoals,
          played: true,
        };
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
