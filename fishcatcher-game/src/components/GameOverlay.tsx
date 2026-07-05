import './GameOverlay.css';

type GameOverlayProps = {
  isGameOver: boolean;
  isWon: boolean;
  score: number;
  fishCaught: number;
  onRestart: () => void;
};

export const GameOverlay = ({
  isGameOver,
  isWon,
  score,
  fishCaught,
  onRestart,
}: GameOverlayProps) => {
  if (!isGameOver) return null;

  return (
    <div className="game-overlay">
      <div className="overlay-content">
        <h2 className={isWon ? 'win-message' : 'game-over-message'}>
          {isWon ? '🎉 You Win!' : 'Game Over'}
        </h2>
        <div className="final-stats">
          <p>
            <strong>Final Score:</strong> {score}
          </p>
          <p>
            <strong>Fish Caught:</strong> {fishCaught}/10
          </p>
        </div>
        <button type="button" className="play-again-button" onClick={onRestart}>
          Play Again
        </button>
      </div>
    </div>
  );
};
