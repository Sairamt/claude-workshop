export type LeaderboardEntry = {
  id: string;
  score: number;
  date: string;
  tiles: number;
};

export type LeaderboardData = LeaderboardEntry[];
