import { LeaderboardData, LeaderboardEntry } from '../types/leaderboard';

const LEADERBOARD_KEY = 'leaderboard2048';
const MAX_ENTRIES = 10;

/**
 * Load leaderboard data from localStorage
 */
export const loadLeaderboard = (): LeaderboardData => {
  try {
    const stored = localStorage.getItem(LEADERBOARD_KEY);
    return stored ? JSON.parse(stored) : [];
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
 * Add a new entry to the leaderboard
 */
export const addLeaderboardEntry = (
  score: number,
  maxTile: number
): LeaderboardData => {
  try {
    const leaderboard = loadLeaderboard();
    const newEntry: LeaderboardEntry = {
      id: `${Date.now()}-${Math.random()}`,
      score,
      date: new Date().toISOString(),
      tiles: maxTile,
    };

    const updated = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);

    saveLeaderboard(updated);
    return updated;
  } catch (error) {
    console.error('Failed to add leaderboard entry:', error);
    return loadLeaderboard();
  }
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
  try {
    const leaderboard = loadLeaderboard();
    if (leaderboard.length < MAX_ENTRIES) return true;
    return score > leaderboard[leaderboard.length - 1].score;
  } catch (error) {
    console.error('Failed to check top score:', error);
    return false;
  }
};
