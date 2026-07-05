import { useState, useCallback, useRef, useEffect } from 'react';
import { GameState } from '../types/game';
import {
  initializeFishes,
  updateFishPosition,
  castBait,
  updateBaitPosition,
  checkCatch,
  markFishAsCaught,
  getRemainingTime,
  isTimerExpired,
  moveBoat,
  shouldSharkEnter,
  createShark,
  updateSharkPosition,
  checkSharkEating,
} from '../utils/fishLogic';
import { addLeaderboardEntry } from '../utils/leaderboard';

const POND_WIDTH = 800;
const POND_HEIGHT = 600;
const BEST_SCORE_KEY = 'fishcatcher-best-score';
const POINTS_PER_FISH = 100;

const loadBestScore = (): number => {
  try {
    const stored = localStorage.getItem(BEST_SCORE_KEY);
    return stored ? parseInt(stored, 10) : 0;
  } catch (error) {
    console.error('Failed to load best score:', error);
    return 0;
  }
};

const saveBestScore = (score: number): void => {
  try {
    localStorage.setItem(BEST_SCORE_KEY, score.toString());
  } catch (error) {
    console.error('Failed to save best score:', error);
  }
};

export const useFishcatcher = () => {
  const [gameState, setGameState] = useState<GameState>(() => ({
    fishes: initializeFishes(POND_WIDTH, POND_HEIGHT, 5), // Level 1: 5 fish
    bait: {
      x: 0,
      y: 0,
      active: false,
      castTime: null,
      swingAmplitude: undefined,
    },
    boatX: POND_WIDTH / 2, // Start boat at center
    score: 0,
    bestScore: loadBestScore(),
    fishCaught: 0,
    timerStart: null,
    isGameOver: false,
    isWon: false,
    level: 1, // Start at Level 1
    shark: null, // No shark in Level 1
    sharkScore: 0, // Shark hasn't eaten any fish yet
  }));

  const animationFrameRef = useRef<number>();
  const hasAddedToLeaderboard = useRef(false);
  const gameStartTimeRef = useRef<number | null>(null);
  const level2StartTimeRef = useRef<number | null>(null); // Track Level 2 start time

  // Cast bait handler
  const handleCastBait = useCallback((x: number, y: number) => {
    setGameState((prev) => {
      // Don't cast if game is over
      if (prev.isGameOver) return prev;

      // Pass current swing amplitude to increase it with each cast
      const newBait = castBait(
        x,
        y,
        { width: POND_WIDTH, height: POND_HEIGHT },
        prev.bait.swingAmplitude
      );

      // Start global timer on first bait cast
      if (!gameStartTimeRef.current) {
        gameStartTimeRef.current = Date.now();
      }

      return {
        ...prev,
        bait: newBait,
        timerStart: gameStartTimeRef.current,
      };
    });
  }, []);

  // Attempt catch handler
  const handleAttemptCatch = useCallback(() => {
    setGameState((prev) => {
      // Can only catch if bait is active
      if (!prev.bait.active || prev.isGameOver) return prev;

      // Check if any uncaught fish is within catch threshold
      const caughtFish = prev.fishes.find(
        (fish) => !fish.caught && checkCatch(fish, prev.bait)
      );

      if (caughtFish) {
        // Successful catch!
        const newFishes = markFishAsCaught(prev.fishes, caughtFish.id);
        const newScore = prev.score + POINTS_PER_FISH;
        const newFishCaught = prev.fishCaught + 1;
        const newBestScore = Math.max(newScore, prev.bestScore);

        if (newBestScore > prev.bestScore) {
          saveBestScore(newBestScore);
        }

        // Check if Level 1 complete (all 5 fish caught)
        const isLevel1Complete = newFishCaught === 5 && prev.level === 1;

        // Check if Level 2 win (10 more fish in Level 2)
        const isLevel2Win = prev.level === 2 && newFishCaught === 15;

        if (isLevel1Complete) {
          // Transition to Level 2
          return {
            ...prev,
            fishes: initializeFishes(POND_WIDTH, POND_HEIGHT, 10), // Spawn 10 new fish in Level 2
            bait: {
              x: 0,
              y: 0,
              active: false,
              castTime: null,
            },
            score: newScore,
            bestScore: newBestScore,
            fishCaught: newFishCaught,
            level: 2, // Move to Level 2
            shark: null, // Shark will appear at 20 seconds
            sharkScore: 0,
            isWon: false,
            isGameOver: false,
          };
        }

        return {
          ...prev,
          fishes: newFishes,
          bait: {
            x: 0,
            y: 0,
            active: false,
            castTime: null,
          },
          score: newScore,
          bestScore: newBestScore,
          fishCaught: newFishCaught,
          isWon: isLevel2Win,
          isGameOver: isLevel2Win,
        };
      }

      // Missed catch - bait remains active
      return prev;
    });
  }, []);

  // Track Level 2 start time
  useEffect(() => {
    if (gameState.level === 2 && level2StartTimeRef.current === null) {
      level2StartTimeRef.current = Date.now();
    }
  }, [gameState.level]);

  // Reset game handler
  const resetGame = useCallback(() => {
    hasAddedToLeaderboard.current = false;
    gameStartTimeRef.current = null;
    level2StartTimeRef.current = null;
    setGameState((prev) => ({
      fishes: initializeFishes(POND_WIDTH, POND_HEIGHT, 5), // Reset to Level 1: 5 fish
      bait: {
        x: 0,
        y: 0,
        active: false,
        castTime: null,
        swingAmplitude: undefined,
      },
      boatX: POND_WIDTH / 2,
      score: 0,
      bestScore: prev.bestScore,
      fishCaught: 0,
      timerStart: null,
      isGameOver: false,
      isWon: false,
      level: 1, // Reset to Level 1
      shark: null,
      sharkScore: 0,
    }));
  }, []);

  // Move boat handler
  const handleMoveBoat = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.isGameOver) return prev;

      return {
        ...prev,
        boatX: moveBoat(prev.boatX, direction, POND_WIDTH),
      };
    });
  }, []);

  // Game loop for fish animation, bait swinging, shark, and timer
  useEffect(() => {
    const gameLoop = () => {
      setGameState((prev) => {
        if (prev.isGameOver) return prev;

        // Update all fish positions
        let updatedFishes = prev.fishes.map((fish) =>
          updateFishPosition(fish, POND_WIDTH, POND_HEIGHT)
        );

        // Update bait position with swinging animation (swing from current boat position)
        const updatedBait = updateBaitPosition(prev.bait, prev.boatX);

        // Shark logic for Level 2
        let updatedShark = prev.shark;
        let updatedSharkScore = prev.sharkScore;

        if (prev.level === 2) {
          // Check if shark should enter (20 seconds after Level 2 starts)
          if (!prev.shark && shouldSharkEnter(level2StartTimeRef.current, prev.level)) {
            updatedShark = createShark(POND_WIDTH, POND_HEIGHT);
          }

          // Update shark position if active
          if (updatedShark && updatedShark.active) {
            updatedShark = updateSharkPosition(
              updatedShark,
              updatedFishes,
              POND_WIDTH,
              POND_HEIGHT
            );

            // Check if shark eats any fish
            const eatenFishIds = checkSharkEating(updatedShark, updatedFishes);
            if (eatenFishIds.length > 0) {
              // Mark eaten fish as caught
              eatenFishIds.forEach((fishId) => {
                updatedFishes = markFishAsCaught(updatedFishes, fishId);
              });
              updatedSharkScore += eatenFishIds.length;
              updatedShark = { ...updatedShark, fishEaten: updatedShark.fishEaten + eatenFishIds.length };
            }

            // Check if shark ate all remaining fish (game over - shark wins)
            const uncaughtCount = updatedFishes.filter((f) => !f.caught).length;
            if (uncaughtCount === 0 && updatedSharkScore > 0) {
              return {
                ...prev,
                fishes: updatedFishes,
                shark: updatedShark,
                sharkScore: updatedSharkScore,
                bait: {
                  x: 0,
                  y: 0,
                  active: false,
                  castTime: null,
                },
                isGameOver: true,
                isWon: false, // Shark won, player lost
              };
            }
          }
        }

        // Check if global timer expired (30 seconds for entire game)
        if (gameStartTimeRef.current && isTimerExpired(gameStartTimeRef.current)) {
          // Time's up - game over
          return {
            ...prev,
            fishes: updatedFishes,
            shark: updatedShark,
            sharkScore: updatedSharkScore,
            bait: {
              x: 0,
              y: 0,
              active: false,
              castTime: null,
            },
            isGameOver: true,
            isWon: false,
          };
        }

        return {
          ...prev,
          fishes: updatedFishes,
          bait: updatedBait,
          shark: updatedShark,
          sharkScore: updatedSharkScore,
        };
      });

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Add to leaderboard on game end
  useEffect(() => {
    if (gameState.isGameOver && !hasAddedToLeaderboard.current) {
      try {
        addLeaderboardEntry(gameState.score, gameState.fishCaught);
        hasAddedToLeaderboard.current = true;
      } catch (error) {
        console.error('Failed to add leaderboard entry:', error);
      }
    }
  }, [gameState.isGameOver, gameState.score, gameState.fishCaught]);

  // Keyboard controls for boat movement
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (gameState.isGameOver) return;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          handleMoveBoat('left');
          break;
        case 'ArrowRight':
          event.preventDefault();
          handleMoveBoat('right');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState.isGameOver, handleMoveBoat]);

  // Calculate remaining time
  const timeRemaining = getRemainingTime(gameState.timerStart);

  return {
    ...gameState,
    timeRemaining,
    pondWidth: POND_WIDTH,
    pondHeight: POND_HEIGHT,
    castBait: handleCastBait,
    attemptCatch: handleAttemptCatch,
    resetGame,
  };
};
