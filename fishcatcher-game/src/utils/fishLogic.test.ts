import {
  createFish,
  initializeFishes,
  updateFishPosition,
  castBait,
  checkCatch,
  markFishAsCaught,
  getRemainingTime,
  isTimerExpired,
  getUncaughtFishCount,
  shouldSharkEnter,
  createShark,
  updateSharkPosition,
  checkSharkEating,
} from './fishLogic';
import { Fish } from '../types/game';

describe('fishLogic', () => {
  const POND_WIDTH = 800;
  const POND_HEIGHT = 600;

  describe('createFish', () => {
    it('should create fish with valid bounds', () => {
      const fish = createFish(1, POND_WIDTH, POND_HEIGHT);

      expect(fish.id).toBe(1);
      expect(fish.x).toBeGreaterThanOrEqual(0);
      expect(fish.x).toBeLessThanOrEqual(POND_WIDTH);
      expect(fish.y).toBeGreaterThanOrEqual(0);
      expect(fish.y).toBeLessThanOrEqual(POND_HEIGHT);
      expect(fish.caught).toBe(false);
      expect(typeof fish.vx).toBe('number');
      expect(typeof fish.vy).toBe('number');
    });
  });

  describe('initializeFishes', () => {
    it('should create 5 fish by default (Level 1)', () => {
      const fishes = initializeFishes(POND_WIDTH, POND_HEIGHT);
      expect(fishes).toHaveLength(5);
    });

    it('should create 10 fish when count specified (Level 2)', () => {
      const fishes = initializeFishes(POND_WIDTH, POND_HEIGHT, 10);
      expect(fishes).toHaveLength(10);
    });

    it('should create fish with unique IDs', () => {
      const fishes = initializeFishes(POND_WIDTH, POND_HEIGHT, 10);
      const ids = fishes.map((f) => f.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(10);
    });
  });

  describe('updateFishPosition', () => {
    it('should update fish position based on velocity', () => {
      const fish: Fish = {
        id: 1,
        x: 400,
        y: 300,
        vx: 2,
        vy: 3,
        caught: false,
      };

      const updated = updateFishPosition(fish, POND_WIDTH, POND_HEIGHT);

      expect(updated.x).toBe(402);
      expect(updated.y).toBe(303);
    });

    it('should bounce off left edge', () => {
      const fish: Fish = {
        id: 1,
        x: 5,
        y: 300,
        vx: -10,
        vy: 0,
        caught: false,
      };

      const updated = updateFishPosition(fish, POND_WIDTH, POND_HEIGHT);

      expect(updated.vx).toBeGreaterThan(0); // Velocity reversed
      expect(updated.x).toBeGreaterThanOrEqual(0);
    });

    it('should bounce off right edge', () => {
      const fish: Fish = {
        id: 1,
        x: 795,
        y: 300,
        vx: 10,
        vy: 0,
        caught: false,
      };

      const updated = updateFishPosition(fish, POND_WIDTH, POND_HEIGHT);

      expect(updated.vx).toBeLessThan(0); // Velocity reversed
      expect(updated.x).toBeLessThanOrEqual(POND_WIDTH);
    });

    it('should not move caught fish', () => {
      const fish: Fish = {
        id: 1,
        x: 400,
        y: 300,
        vx: 2,
        vy: 3,
        caught: true,
      };

      const updated = updateFishPosition(fish, POND_WIDTH, POND_HEIGHT);

      expect(updated.x).toBe(400);
      expect(updated.y).toBe(300);
    });
  });

  describe('castBait', () => {
    it('should create active bait at click position', () => {
      const bait = castBait(400, 300, {
        width: POND_WIDTH,
        height: POND_HEIGHT,
      });

      expect(bait.x).toBe(400);
      expect(bait.y).toBe(300);
      expect(bait.active).toBe(true);
      expect(bait.castTime).not.toBeNull();
    });

    it('should clamp bait position to pond bounds', () => {
      const bait = castBait(1000, -50, {
        width: POND_WIDTH,
        height: POND_HEIGHT,
      });

      expect(bait.x).toBe(POND_WIDTH);
      expect(bait.y).toBe(0);
    });
  });

  describe('checkCatch', () => {
    const bait = {
      x: 400,
      y: 300,
      active: true,
      castTime: Date.now(),
    };

    it('should return true when fish is within threshold', () => {
      const fish: Fish = {
        id: 1,
        x: 420,
        y: 310,
        vx: 0,
        vy: 0,
        caught: false,
      };

      expect(checkCatch(fish, bait, 50)).toBe(true);
    });

    it('should return false when fish is beyond threshold', () => {
      const fish: Fish = {
        id: 1,
        x: 500,
        y: 400,
        vx: 0,
        vy: 0,
        caught: false,
      };

      expect(checkCatch(fish, bait, 50)).toBe(false);
    });

    it('should return false when bait is not active', () => {
      const inactiveBait = { ...bait, active: false };
      const fish: Fish = {
        id: 1,
        x: 405,
        y: 305,
        vx: 0,
        vy: 0,
        caught: false,
      };

      expect(checkCatch(fish, inactiveBait, 50)).toBe(false);
    });

    it('should return false when fish is already caught', () => {
      const fish: Fish = {
        id: 1,
        x: 405,
        y: 305,
        vx: 0,
        vy: 0,
        caught: true,
      };

      expect(checkCatch(fish, bait, 50)).toBe(false);
    });
  });

  describe('markFishAsCaught', () => {
    it('should mark specified fish as caught', () => {
      const fishes: Fish[] = [
        { id: 1, x: 100, y: 100, vx: 1, vy: 1, caught: false },
        { id: 2, x: 200, y: 200, vx: 1, vy: 1, caught: false },
      ];

      const updated = markFishAsCaught(fishes, 1);

      expect(updated[0].caught).toBe(true);
      expect(updated[1].caught).toBe(false);
    });

    it('should not modify other fish', () => {
      const fishes: Fish[] = [
        { id: 1, x: 100, y: 100, vx: 1, vy: 1, caught: false },
        { id: 2, x: 200, y: 200, vx: -1, vy: -1, caught: false },
      ];

      const updated = markFishAsCaught(fishes, 1);

      expect(updated[1].x).toBe(200);
      expect(updated[1].vx).toBe(-1);
    });
  });

  describe('getRemainingTime', () => {
    it('should return 0 when timerStart is null', () => {
      expect(getRemainingTime(null)).toBe(0);
    });

    it('should return seconds remaining', () => {
      const start = Date.now() - 3000; // 3 seconds ago
      const remaining = getRemainingTime(start, 10000);
      expect(remaining).toBe(7);
    });

    it('should return 0 when timer expired', () => {
      const start = Date.now() - 11000; // 11 seconds ago
      const remaining = getRemainingTime(start, 10000);
      expect(remaining).toBe(0);
    });
  });

  describe('isTimerExpired', () => {
    it('should return false when timerStart is null', () => {
      expect(isTimerExpired(null)).toBe(false);
    });

    it('should return false when timer has not expired', () => {
      const start = Date.now() - 5000; // 5 seconds ago
      expect(isTimerExpired(start, 10000)).toBe(false);
    });

    it('should return true when timer has expired', () => {
      const start = Date.now() - 11000; // 11 seconds ago
      expect(isTimerExpired(start, 10000)).toBe(true);
    });
  });

  describe('getUncaughtFishCount', () => {
    it('should count uncaught fish', () => {
      const fishes: Fish[] = [
        { id: 1, x: 100, y: 100, vx: 1, vy: 1, caught: false },
        { id: 2, x: 200, y: 200, vx: 1, vy: 1, caught: true },
        { id: 3, x: 300, y: 300, vx: 1, vy: 1, caught: false },
      ];

      expect(getUncaughtFishCount(fishes)).toBe(2);
    });

    it('should return 0 when all fish caught', () => {
      const fishes: Fish[] = [
        { id: 1, x: 100, y: 100, vx: 1, vy: 1, caught: true },
        { id: 2, x: 200, y: 200, vx: 1, vy: 1, caught: true },
      ];

      expect(getUncaughtFishCount(fishes)).toBe(0);
    });
  });

  describe('shouldSharkEnter', () => {
    it('should return false for Level 1', () => {
      const start = Date.now() - 25000; // 25 seconds ago
      expect(shouldSharkEnter(start, 1)).toBe(false);
    });

    it('should return false before 20 seconds in Level 2', () => {
      const start = Date.now() - 10000; // 10 seconds ago
      expect(shouldSharkEnter(start, 2)).toBe(false);
    });

    it('should return true after 20 seconds in Level 2', () => {
      const start = Date.now() - 25000; // 25 seconds ago
      expect(shouldSharkEnter(start, 2)).toBe(true);
    });

    it('should return false when gameStartTime is null', () => {
      expect(shouldSharkEnter(null, 2)).toBe(false);
    });
  });

  describe('createShark', () => {
    it('should create shark with valid initial state', () => {
      const shark = createShark(POND_WIDTH, POND_HEIGHT);

      expect(shark.x).toBe(-50); // Starts off-screen
      expect(shark.y).toBe(POND_HEIGHT / 2);
      expect(shark.vx).toBeGreaterThan(0); // Moving right
      expect(shark.active).toBe(true);
      expect(shark.fishEaten).toBe(0);
      expect(shark.entryTime).not.toBeNull();
    });
  });

  describe('updateSharkPosition', () => {
    it('should move shark toward nearest fish', () => {
      const shark = {
        x: 100,
        y: 300,
        vx: 3,
        vy: 0,
        active: true,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [
        { id: 1, x: 300, y: 300, vx: 1, vy: 1, caught: false },
      ];

      const updated = updateSharkPosition(shark, fishes, POND_WIDTH, POND_HEIGHT);

      // Shark should move toward fish (x increases)
      expect(updated.x).toBeGreaterThan(shark.x);
      expect(updated.vx).toBeGreaterThan(0); // Moving right toward fish
    });

    it('should patrol when no fish nearby', () => {
      const shark = {
        x: 100,
        y: 300,
        vx: 3,
        vy: 0,
        active: true,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [
        { id: 1, x: 700, y: 300, vx: 1, vy: 1, caught: false }, // Far away
      ];

      const updated = updateSharkPosition(shark, fishes, POND_WIDTH, POND_HEIGHT);

      // Shark should continue patrol
      expect(updated.active).toBe(true);
    });

    it('should bounce off edges', () => {
      const shark = {
        x: 795,
        y: 300,
        vx: 10,
        vy: 0,
        active: true,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [];

      const updated = updateSharkPosition(shark, fishes, POND_WIDTH, POND_HEIGHT);

      // Velocity should reverse
      expect(updated.vx).toBeLessThan(0);
    });
  });

  describe('checkSharkEating', () => {
    it('should detect fish within eating range', () => {
      const shark = {
        x: 300,
        y: 300,
        vx: 3,
        vy: 0,
        active: true,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [
        { id: 1, x: 310, y: 305, vx: 1, vy: 1, caught: false }, // Within range
        { id: 2, x: 500, y: 500, vx: 1, vy: 1, caught: false }, // Out of range
      ];

      const eatenIds = checkSharkEating(shark, fishes);

      expect(eatenIds).toContain(1);
      expect(eatenIds).not.toContain(2);
    });

    it('should not eat already caught fish', () => {
      const shark = {
        x: 300,
        y: 300,
        vx: 3,
        vy: 0,
        active: true,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [
        { id: 1, x: 305, y: 305, vx: 1, vy: 1, caught: true },
      ];

      const eatenIds = checkSharkEating(shark, fishes);

      expect(eatenIds).toHaveLength(0);
    });

    it('should return empty array when shark inactive', () => {
      const shark = {
        x: 300,
        y: 300,
        vx: 0,
        vy: 0,
        active: false,
        entryTime: Date.now(),
        fishEaten: 0,
      };

      const fishes: Fish[] = [
        { id: 1, x: 305, y: 305, vx: 1, vy: 1, caught: false },
      ];

      const eatenIds = checkSharkEating(shark, fishes);

      expect(eatenIds).toHaveLength(0);
    });
  });
});
