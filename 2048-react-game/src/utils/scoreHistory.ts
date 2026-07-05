import { ScoreHistory, ScoreHistoryEntry } from '../types/scoreHistory';

const HISTORY_KEY = 'scoreHistory2048';
const MAX_ENTRIES = 50;

export const loadHistory = (): ScoreHistory => {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load score history:', error);
    return [];
  }
};

export const saveHistory = (data: ScoreHistory): void => {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save score history:', error);
  }
};

export const addHistoryEntry = (
  score: number,
  maxTile: number,
  won: boolean
): ScoreHistory => {
  try {
    const history = loadHistory();
    const newEntry: ScoreHistoryEntry = {
      id: `${Date.now()}-${Math.random()}`,
      score,
      date: new Date().toISOString(),
      tiles: maxTile,
      won,
    };
    const updated = [newEntry, ...history].slice(0, MAX_ENTRIES);
    saveHistory(updated);
    return updated;
  } catch (error) {
    console.error('Failed to add history entry:', error);
    return loadHistory();
  }
};

export const clearHistory = (): void => {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (error) {
    console.error('Failed to clear score history:', error);
  }
};
