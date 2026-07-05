/**
 * Position in 2D space
 */
export type Position = {
  x: number;
  y: number;
};

/**
 * Fish entity with position and velocity
 */
export type Fish = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  caught: boolean;
};

/**
 * Bullshark entity for Level 2 - aggressive predator
 */
export type Shark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  entryTime: number | null; // When shark entered
  fishEaten: number; // Count of fish eaten by shark
};

/**
 * Bait state with position and active status
 */
export type Bait = {
  x: number;
  y: number;
  active: boolean;
  castTime: number | null;
  swingAmplitude?: number; // Swing radius increases with interaction
};

/**
 * Complete game state
 */
export type GameState = {
  fishes: Fish[];
  bait: Bait;
  boatX: number; // Boat horizontal position
  score: number;
  bestScore: number;
  fishCaught: number;
  timerStart: number | null;
  isGameOver: boolean;
  isWon: boolean;
  level: number; // Current level (1 or 2)
  shark: Shark | null; // Bullshark in level 2
  sharkScore: number; // Fish eaten by shark
};

/**
 * Pond dimensions
 */
export type PondDimensions = {
  width: number;
  height: number;
};
