import {
  loadHistory,
  saveHistory,
  addHistoryEntry,
  clearHistory,
} from './scoreHistory';
import { ScoreHistory } from '../types/scoreHistory';

describe('scoreHistory utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('loadHistory', () => {
    it('should return empty array when no data exists', () => {
      expect(loadHistory()).toEqual([]);
    });

    it('should load saved history data', () => {
      const mockData: ScoreHistory = [
        {
          id: '1',
          score: 1000,
          date: '2026-07-01T10:00:00.000Z',
          tiles: 256,
          won: false,
        },
      ];
      localStorage.setItem('scoreHistory2048', JSON.stringify(mockData));
      expect(loadHistory()).toEqual(mockData);
    });

    it('should handle corrupted data gracefully', () => {
      localStorage.setItem('scoreHistory2048', 'invalid json');
      const consoleError = jest.spyOn(console, 'error').mockImplementation();

      expect(loadHistory()).toEqual([]);
      expect(consoleError).toHaveBeenCalled();

      consoleError.mockRestore();
    });
  });

  describe('saveHistory', () => {
    it('should save history data to localStorage', () => {
      const mockData: ScoreHistory = [
        {
          id: '1',
          score: 1000,
          date: '2026-07-01T10:00:00.000Z',
          tiles: 256,
          won: true,
        },
      ];
      saveHistory(mockData);
      const stored = localStorage.getItem('scoreHistory2048');
      expect(JSON.parse(stored!)).toEqual(mockData);
    });
  });

  describe('addHistoryEntry', () => {
    it('should add a new entry to empty history', () => {
      const result = addHistoryEntry(1000, 256, false);
      expect(result).toHaveLength(1);
      expect(result[0].score).toBe(1000);
      expect(result[0].tiles).toBe(256);
      expect(result[0].won).toBe(false);
    });

    it('should prepend new entries (newest first)', () => {
      addHistoryEntry(1000, 256, false);
      addHistoryEntry(2000, 512, true);
      const result = loadHistory();

      expect(result[0].score).toBe(2000);
      expect(result[1].score).toBe(1000);
    });

    it('should record won flag correctly', () => {
      addHistoryEntry(500, 128, true);
      const result = loadHistory();
      expect(result[0].won).toBe(true);
    });

    it('should limit to 50 entries', () => {
      for (let i = 0; i < 55; i++) {
        addHistoryEntry(i * 100, 128, false);
      }
      expect(loadHistory()).toHaveLength(50);
    });

    it('should generate unique IDs', () => {
      addHistoryEntry(1000, 256, false);
      addHistoryEntry(2000, 512, false);
      const result = loadHistory();
      expect(result[0].id).not.toBe(result[1].id);
    });
  });

  describe('clearHistory', () => {
    it('should remove history from localStorage', () => {
      addHistoryEntry(1000, 256, false);
      expect(localStorage.getItem('scoreHistory2048')).toBeTruthy();

      clearHistory();
      expect(localStorage.getItem('scoreHistory2048')).toBeNull();
    });
  });
});
