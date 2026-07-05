import { useState } from 'react';
import { Header } from './components/Header';
import { Grid } from './components/Grid';
import { GameOverlay } from './components/GameOverlay';
import { Leaderboard } from './components/Leaderboard';
import { ScoreHistorySidebar } from './components/ScoreHistorySidebar';
import { useGame } from './hooks/useGame';
import './App.css';

const App = () => {
  const { board, score, bestScore, isGameOver, isWon, resetGame } = useGame();
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  return (
    <div className="app">
      <Header score={score} bestScore={bestScore} onRestart={resetGame} />
      <div className="main-layout">
        <div className="game-container">
          <Grid board={board} />
          <GameOverlay
            isGameOver={isGameOver}
            isWon={isWon}
            onRestart={resetGame}
          />
        </div>
        <ScoreHistorySidebar />
      </div>
      <div className="instructions">
        <p>
          <strong>HOW TO PLAY:</strong> Use your <strong>arrow keys</strong> to
          move the tiles. When two tiles with the same number touch, they{' '}
          <strong>merge into one!</strong>
        </p>
      </div>
      <div className="leaderboard-button-container">
        <button
          type="button"
          className="leaderboard-button"
          onClick={() => setIsLeaderboardOpen(true)}
        >
          View Leaderboard
        </button>
      </div>
      <Leaderboard
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
};

export default App;
