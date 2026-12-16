export interface Trophy {
  id: string;
  name: string;
  description: string;
  tier: "bronze" | "silver" | "gold" | "platinum";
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
  trophyCount: {
    bronze: number;
    silver: number;
    gold: number;
    platinum: number;
  };
  onlineStatus: "online" | "offline" | "away";
}

export type Page =
  | "home"
  | "library"
  | "competitions"
  | "trophies"
  | "settings"
  | "profile";
