import { LeaderboardData, LeaderboardEntry } from '../types/leaderboard';

const LEADERBOARD_KEY = 'fishcatcher-leaderboard';
const MAX_ENTRIES = 10;

/**
 * Load leaderboard data from localStorage
 */
export const loadLeaderboard = (): LeaderboardData => {
  try {
    const stored = localStorage.getItem(LEADERBOARD_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch (error) {
    console.error('Failed to load leaderboard:', error);
    return [];
  }
};

/**
 * Save leaderboard data to localStorage
 */
export const saveLeaderboard = (data: LeaderboardData): void => {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save leaderboard:', error);
  }
};

/**
 * Add a new leaderboard entry
 */
export const addLeaderboardEntry = (
  score: number,
  fishCaught: number
): LeaderboardData => {
  const current = loadLeaderboard();
  const newEntry: LeaderboardEntry = {
    id: Date.now().toString(),
    score,
    fishCaught,
    date: new Date().toISOString(),
  };

  const updated = [...current, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ENTRIES);

  saveLeaderboard(updated);
  return updated;
};

/**
 * Clear all leaderboard data
 */
export const clearLeaderboard = (): void => {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch (error) {
    console.error('Failed to clear leaderboard:', error);
  }
};

/**
 * Check if a score qualifies for the leaderboard
 */
export const isTopScore = (score: number): boolean => {
  const leaderboard = loadLeaderboard();
  if (leaderboard.length < MAX_ENTRIES) return true;
  return score > leaderboard[leaderboard.length - 1].score;
};
