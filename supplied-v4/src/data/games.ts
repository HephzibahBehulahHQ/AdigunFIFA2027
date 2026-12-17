import { Game, UserProfile } from "../types";

export const games: Game[] = [
  {
    id: "fifa2027",
    title: "FIFA 2027",
    genre: "Sports",
    developer: "EA Sports",
    publisher: "Electronic Arts",
    releaseDate: "2026-09-27",
    rating: 4.8,
    size: "78.4 GB",
    description:
      "The next generation of football. Real leagues, real nations, real players. World Cup, Champions League, Premier League, LaLiga, Bundesliga, Serie A, Ligue 1, NPFL.",
    cover: "https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=600",
    banner:
      "https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=1600",
    installed: true,
    lastPlayed: "2026-12-01T18:32:00Z",
    playTime: "142h 18m",
    progress: 67,
    tags: ["Football", "World Cup", "Leagues", "Multiplayer"],
    trophies: [
      {
        id: "f1",
        name: "Kickoff King",
        description: "Win your first match",
        tier: "bronze",
        unlocked: true,
        unlockedAt: "2026-09-28",
      },
      {
        id: "f2",
        name: "Golden Boot",
        description: "Score 50 goals",
        tier: "silver",
        unlocked: true,
        unlockedAt: "2026-10-15",
      },
      {
        id: "f3",
        name: "World Champion",
        description: "Win the World Cup",
        tier: "gold",
        unlocked: false,
      },
      {
        id: "f4",
        name: "Legend",
        description: "Complete everything",
        tier: "platinum",
        unlocked: false,
      },
    ],
  },
];

export const defaultProfile: UserProfile = {
  id: "u1",
  username: "AdigunFIFA",
  avatar:
    "https://api.dicebear.com/7.x/bottts/svg?seed=adigun&backgroundColor=00a8ff",
  level: 42,
  xp: 4820,
  xpToNext: 10000,
  trophyCount: { bronze: 87, silver: 34, gold: 12, platinum: 3 },
  onlineStatus: "online",
};
