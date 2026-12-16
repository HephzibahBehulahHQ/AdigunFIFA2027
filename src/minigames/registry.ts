// Registry maps a game to its playable minigame component + trophy triggers
import { ComponentType } from 'react';

export interface MiniGameProps {
  gameId: string;
  onTrophy: (trophyId: string) => void;
  onExit: () => void;
}

export interface MiniGameDef {
  component: ComponentType<MiniGameProps>;
  trophyMap: Record<string, string>; // event → trophyId
}

export const minigameRegistry: Record<string, MiniGameDef> = {};
