/**
 * Leaderboard entry with score and metadata
 */
export type LeaderboardEntry = {
  id: string;
  score: number;
  fishCaught: number;
  date: string;
};

/**
 * Array of leaderboard entries
 */
export type LeaderboardData = LeaderboardEntry[];
