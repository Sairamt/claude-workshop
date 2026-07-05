import { Fish, Bait, Position, PondDimensions, Shark } from '../types/game';

const FISH_SPEED = 2;
const CATCH_THRESHOLD = 50; // pixels
const TIMER_DURATION = 30000; // 30 seconds in milliseconds for entire game
const SWING_AMPLITUDE_BASE = 60; // Base pixels for bait swing
const SWING_AMPLITUDE_INCREMENT = 20; // Increase per interaction
const SWING_AMPLITUDE_MAX = 140; // Maximum swing amplitude
const SWING_FREQUENCY = 0.006; // radians per millisecond (increased for faster swing)
const BOAT_SPEED = 5; // pixels per frame for boat movement

// Shark constants
const SHARK_ENTRY_TIME = 20000; // 20 seconds into the game
const SHARK_SPEED = 3.5; // Faster than fish
const SHARK_HUNTING_RANGE = 200; // Distance to detect fish
const SHARK_EATING_RANGE = 30; // Distance to eat fish

/**
 * Create a new fish with random position and velocity
 */
export const createFish = (
  id: number,
  pondWidth: number,
  pondHeight: number
): Fish => {
  const margin = 30;
  return {
    id,
    x: margin + Math.random() * (pondWidth - 2 * margin),
    y: margin + Math.random() * (pondHeight - 2 * margin),
    vx: (Math.random() - 0.5) * FISH_SPEED * 2,
    vy: (Math.random() - 0.5) * FISH_SPEED * 2,
    caught: false,
  };
};

/**
 * Initialize array of fish (5 for Level 1, 10 for Level 2)
 */
export const initializeFishes = (
  pondWidth: number,
  pondHeight: number,
  count: number = 5
): Fish[] => {
  return Array.from({ length: count }, (_, i) =>
    createFish(i, pondWidth, pondHeight)
  );
};

/**
 * Update fish position and handle edge bouncing
 */
export const updateFishPosition = (
  fish: Fish,
  pondWidth: number,
  pondHeight: number
): Fish => {
  if (fish.caught) return fish;

  let newX = fish.x + fish.vx;
  let newY = fish.y + fish.vy;
  let newVx = fish.vx;
  let newVy = fish.vy;

  // Bounce off edges
  if (newX <= 0 || newX >= pondWidth) {
    newVx = -fish.vx;
    newX = Math.max(0, Math.min(pondWidth, newX));
  }

  if (newY <= 0 || newY >= pondHeight) {
    newVy = -fish.vy;
    newY = Math.max(0, Math.min(pondHeight, newY));
  }

  return {
    ...fish,
    x: newX,
    y: newY,
    vx: newVx,
    vy: newVy,
  };
};

/**
 * Cast bait from boat position to click position (with swinging animation)
 */
export const castBait = (
  clickX: number,
  clickY: number,
  pondDimensions: PondDimensions,
  currentSwingAmplitude?: number
): Bait => {
  // Center bait position (will swing around this point)
  const centerX = Math.max(0, Math.min(pondDimensions.width, clickX));
  const centerY = Math.max(0, Math.min(pondDimensions.height, clickY));

  // Increase swing amplitude with each cast (user interaction)
  const newAmplitude = currentSwingAmplitude
    ? Math.min(currentSwingAmplitude + SWING_AMPLITUDE_INCREMENT, SWING_AMPLITUDE_MAX)
    : SWING_AMPLITUDE_BASE;

  return {
    x: centerX,
    y: centerY,
    active: true,
    castTime: Date.now(),
    swingAmplitude: newAmplitude,
  };
};

/**
 * Update bait position with swinging animation
 */
export const updateBaitPosition = (bait: Bait, boatX: number): Bait => {
  if (!bait.active || !bait.castTime) return bait;

  const elapsed = Date.now() - bait.castTime;
  const amplitude = bait.swingAmplitude || SWING_AMPLITUDE_BASE;

  // Calculate swing using sine wave (pendulum motion)
  const swingOffset = Math.sin(elapsed * SWING_FREQUENCY) * amplitude;

  // Bait swings horizontally from boat position
  const swingingX = boatX + swingOffset;

  return {
    ...bait,
    x: swingingX,
  };
};

/**
 * Calculate distance between two positions
 */
const getDistance = (pos1: Position, pos2: Position): number => {
  const dx = pos1.x - pos2.x;
  const dy = pos1.y - pos2.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/**
 * Check if catch is successful (fish within threshold of bait)
 */
export const checkCatch = (
  fish: Fish,
  bait: Bait,
  threshold: number = CATCH_THRESHOLD
): boolean => {
  if (!bait.active || fish.caught) return false;
  const distance = getDistance(
    { x: fish.x, y: fish.y },
    { x: bait.x, y: bait.y }
  );
  return distance <= threshold;
};

/**
 * Remove caught fish from array by marking as caught
 */
export const markFishAsCaught = (fishes: Fish[], fishId: number): Fish[] => {
  return fishes.map((fish) =>
    fish.id === fishId ? { ...fish, caught: true } : fish
  );
};

/**
 * Get remaining time in seconds
 */
export const getRemainingTime = (
  timerStart: number | null,
  duration: number = TIMER_DURATION
): number => {
  if (timerStart === null) return 0;
  const elapsed = Date.now() - timerStart;
  const remaining = Math.max(0, duration - elapsed);
  return Math.ceil(remaining / 1000);
};

/**
 * Check if timer has expired
 */
export const isTimerExpired = (
  timerStart: number | null,
  duration: number = TIMER_DURATION
): boolean => {
  if (timerStart === null) return false;
  return Date.now() - timerStart >= duration;
};

/**
 * Get count of uncaught fish
 */
export const getUncaughtFishCount = (fishes: Fish[]): number => {
  return fishes.filter((fish) => !fish.caught).length;
};

/**
 * Move boat horizontally (constrained to pond width)
 */
export const moveBoat = (
  currentX: number,
  direction: 'left' | 'right',
  pondWidth: number
): number => {
  const newX = direction === 'left' ? currentX - BOAT_SPEED : currentX + BOAT_SPEED;
  return Math.max(0, Math.min(pondWidth, newX));
};

/**
 * Check if shark should enter (20 seconds into Level 2)
 */
export const shouldSharkEnter = (
  gameStartTime: number | null,
  level: number
): boolean => {
  if (level !== 2 || gameStartTime === null) return false;
  const elapsed = Date.now() - gameStartTime;
  return elapsed >= SHARK_ENTRY_TIME;
};

/**
 * Create shark entering from the side of the pond
 */
export const createShark = (_pondWidth: number, pondHeight: number): Shark => {
  // Enter from left side, middle height
  return {
    x: -50, // Start off-screen left
    y: pondHeight / 2,
    vx: SHARK_SPEED,
    vy: 0,
    active: true,
    entryTime: Date.now(),
    fishEaten: 0,
  };
};

/**
 * Update shark position with aggressive AI - hunts nearest fish
 */
export const updateSharkPosition = (
  shark: Shark,
  fishes: Fish[],
  pondWidth: number,
  pondHeight: number
): Shark => {
  if (!shark.active) return shark;

  // Find nearest uncaught fish
  const uncaughtFish = fishes.filter((fish) => !fish.caught);

  if (uncaughtFish.length === 0) {
    // No fish left - swim aggressively in random pattern
    let newX = shark.x + shark.vx;
    let newY = shark.y + shark.vy;
    let newVx = shark.vx;
    let newVy = shark.vy;

    // Bounce off edges aggressively
    if (newX <= 0 || newX >= pondWidth) {
      newVx = -shark.vx;
      newX = Math.max(0, Math.min(pondWidth, newX));
    }
    if (newY <= 0 || newY >= pondHeight) {
      newVy = -shark.vy;
      newY = Math.max(0, Math.min(pondHeight, newY));
    }

    return {
      ...shark,
      x: newX,
      y: newY,
      vx: newVx,
      vy: newVy,
    };
  }

  // Find closest fish
  let closestFish: Fish | null = null;
  let closestDistance = Infinity;

  uncaughtFish.forEach((fish) => {
    const dist = getDistance(
      { x: shark.x, y: shark.y },
      { x: fish.x, y: fish.y }
    );
    if (dist < closestDistance) {
      closestDistance = dist;
      closestFish = fish;
    }
  });

  if (closestFish && closestDistance <= SHARK_HUNTING_RANGE) {
    // Hunt the closest fish aggressively
    const targetFish: Fish = closestFish;
    const dx = targetFish.x - shark.x;
    const dy = targetFish.y - shark.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 0) {
      // Move toward fish at SHARK_SPEED
      const newVx = (dx / distance) * SHARK_SPEED;
      const newVy = (dy / distance) * SHARK_SPEED;

      return {
        ...shark,
        x: shark.x + newVx,
        y: shark.y + newVy,
        vx: newVx,
        vy: newVy,
      };
    }
  }

  // Default movement - patrol aggressively
  let newX = shark.x + shark.vx;
  let newY = shark.y + shark.vy;
  let newVx = shark.vx;
  let newVy = shark.vy;

  // Bounce off edges
  if (newX <= 0 || newX >= pondWidth) {
    newVx = -shark.vx;
    newX = Math.max(0, Math.min(pondWidth, newX));
  }
  if (newY <= 0 || newY >= pondHeight) {
    newVy = -shark.vy;
    newY = Math.max(0, Math.min(pondHeight, newY));
  }

  return {
    ...shark,
    x: newX,
    y: newY,
    vx: newVx,
    vy: newVy,
  };
};

/**
 * Check if shark eats fish and return eaten fish IDs
 */
export const checkSharkEating = (
  shark: Shark,
  fishes: Fish[]
): number[] => {
  if (!shark.active) return [];

  const eatenFishIds: number[] = [];

  fishes.forEach((fish) => {
    if (!fish.caught) {
      const distance = getDistance(
        { x: shark.x, y: shark.y },
        { x: fish.x, y: fish.y }
      );

      if (distance <= SHARK_EATING_RANGE) {
        eatenFishIds.push(fish.id);
      }
    }
  });

  return eatenFishIds;
};
