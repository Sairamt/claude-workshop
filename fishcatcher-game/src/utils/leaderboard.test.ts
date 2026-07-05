import {
  loadLeaderboard,
  saveLeaderboard,
  addLeaderboardEntry,
  clearLeaderboard,
  isTopScore,
} from './leaderboard';
import { LeaderboardData } from '../types/leaderboard';

describe('leaderboard utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('loadLeaderboard', () => {
    it('should return empty array when no data exists', () => {
      const result = loadLeaderboard();
      expect(result).toEqual([]);
    });

    it('should load saved leaderboard data', () => {
      const mockData: LeaderboardData = [
        {
          id: '1',
          score: 1000,
          fishCaught: 10,
          date: '2026-07-04T10:00:00.000Z',
        },
      ];
      localStorage.setItem('fishcatcher-leaderboard', JSON.stringify(mockData));

      const result = loadLeaderboard();
      expect(result).toEqual(mockData);
    });

    it('should handle corrupted data gracefully', () => {
      localStorage.setItem('fishcatcher-leaderboard', 'invalid json');
      const consoleError = jest.spyOn(console, 'error').mockImplementation();

      const result = loadLeaderboard();
      expect(result).toEqual([]);
      expect(consoleError).toHaveBeenCalled();

      consoleError.mockRestore();
    });
  });

  describe('saveLeaderboard', () => {
    it('should save leaderboard data to localStorage', () => {
      const mockData: LeaderboardData = [
        {
          id: '1',
          score: 1000,
          fishCaught: 10,
          date: '2026-07-04T10:00:00.000Z',
        },
      ];

      saveLeaderboard(mockData);

      const stored = localStorage.getItem('fishcatcher-leaderboard');
      expect(stored).toBeTruthy();
      expect(JSON.parse(stored!)).toEqual(mockData);
    });
  });

  describe('addLeaderboardEntry', () => {
    it('should add a new entry to empty leaderboard', () => {
      const result = addLeaderboardEntry(1000, 10);

      expect(result).toHaveLength(1);
      expect(result[0].score).toBe(1000);
      expect(result[0].fishCaught).toBe(10);
    });

    it('should sort entries by score descending', () => {
      addLeaderboardEntry(1000, 8);
      addLeaderboardEntry(2000, 10);
      const result = addLeaderboardEntry(1500, 9);

      expect(result[0].score).toBe(2000);
      expect(result[1].score).toBe(1500);
      expect(result[2].score).toBe(1000);
    });

    it('should limit to top 10 entries', () => {
      for (let i = 1; i <= 12; i++) {
        addLeaderboardEntry(i * 100, 10);
      }

      const result = loadLeaderboard();
      expect(result).toHaveLength(10);
      expect(result[0].score).toBe(1200);
      expect(result[9].score).toBe(300);
    });

    it('should generate IDs for entries', () => {
      const result = addLeaderboardEntry(1000, 10);
      expect(result[0].id).toBeDefined();
      expect(typeof result[0].id).toBe('string');
      expect(result[0].id.length).toBeGreaterThan(0);
    });

    it('should include date for entries', () => {
      const result = addLeaderboardEntry(1000, 10);
      expect(result[0].date).toBeDefined();
      expect(typeof result[0].date).toBe('string');
    });
  });

  describe('clearLeaderboard', () => {
    it('should remove leaderboard data from localStorage', () => {
      addLeaderboardEntry(1000, 10);
      expect(localStorage.getItem('fishcatcher-leaderboard')).toBeTruthy();

      clearLeaderboard();
      expect(localStorage.getItem('fishcatcher-leaderboard')).toBeNull();
    });
  });

  describe('isTopScore', () => {
    it('should return true when leaderboard has less than 10 entries', () => {
      addLeaderboardEntry(1000, 10);
      expect(isTopScore(500)).toBe(true);
    });

    it('should return true when score beats lowest entry', () => {
      for (let i = 1; i <= 10; i++) {
        addLeaderboardEntry(i * 100, 10);
      }

      expect(isTopScore(150)).toBe(true);
    });

    it('should return false when score does not beat lowest entry', () => {
      for (let i = 1; i <= 10; i++) {
        addLeaderboardEntry(i * 100, 10);
      }

      expect(isTopScore(50)).toBe(false);
    });

    it('should return true for empty leaderboard', () => {
      expect(isTopScore(100)).toBe(true);
    });
  });
});
