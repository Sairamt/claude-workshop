import { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Direction } from '../types/game';
import {
  initializeBoard,
  moveBoard,
  addRandomTile,
  canMove,
  hasWon,
} from '../utils/gameLogic';
import { addLeaderboardEntry } from '../utils/leaderboard';
import { addHistoryEntry } from '../utils/scoreHistory';

const BEST_SCORE_KEY = 'bestScore2048';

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

const getMaxTile = (board: GameState['board']): number => {
  let max = 0;
  board.forEach((row) => {
    row.forEach((tile) => {
      if (tile && tile.value > max) {
        max = tile.value;
      }
    });
  });
  return max;
};

export const useGame = () => {
  const [gameState, setGameState] = useState<GameState>(() => ({
    board: initializeBoard(),
    score: 0,
    bestScore: loadBestScore(),
    isGameOver: false,
    isWon: false,
  }));
  const hasAddedToLeaderboard = useRef(false);
  const hasAddedToHistory = useRef(false);

  const move = useCallback((direction: Direction) => {
    setGameState((prevState) => {
      if (prevState.isGameOver) return prevState;

      const { board: newBoard, score: addedScore, moved } = moveBoard(
        prevState.board,
        direction
      );

      if (!moved) return prevState;

      const boardWithNewTile = addRandomTile(newBoard);
      const newScore = prevState.score + addedScore;
      const newBestScore = Math.max(newScore, prevState.bestScore);

      if (newBestScore > prevState.bestScore) {
        saveBestScore(newBestScore);
      }

      const won = hasWon(boardWithNewTile);
      const gameOver = !canMove(boardWithNewTile);

      return {
        board: boardWithNewTile,
        score: newScore,
        bestScore: newBestScore,
        isGameOver: gameOver,
        isWon: won && !prevState.isWon,
      };
    });
  }, []);

  const resetGame = useCallback(() => {
    hasAddedToLeaderboard.current = false;
    hasAddedToHistory.current = false;
    setGameState((prevState) => ({
      board: initializeBoard(),
      score: 0,
      bestScore: prevState.bestScore,
      isGameOver: false,
      isWon: false,
    }));
  }, []);

  useEffect(() => {
    if (gameState.isGameOver && !hasAddedToLeaderboard.current) {
      try {
        const maxTile = getMaxTile(gameState.board);
        addLeaderboardEntry(gameState.score, maxTile);
        hasAddedToLeaderboard.current = true;
      } catch (error) {
        console.error('Failed to add leaderboard entry:', error);
      }
    }
  }, [gameState.isGameOver, gameState.score, gameState.board]);

  useEffect(() => {
    if (
      (gameState.isGameOver || gameState.isWon) &&
      !hasAddedToHistory.current
    ) {
      try {
        const maxTile = getMaxTile(gameState.board);
        addHistoryEntry(gameState.score, maxTile, gameState.isWon);
        hasAddedToHistory.current = true;
      } catch (error) {
        console.error('Failed to add history entry:', error);
      }
    }
  }, [gameState.isGameOver, gameState.isWon, gameState.score, gameState.board]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const keyMap: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };

      const direction = keyMap[event.key];
      if (direction) {
        event.preventDefault();
        move(direction);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [move]);

  return {
    ...gameState,
    move,
    resetGame,
  };
};
