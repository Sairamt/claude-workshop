import './GameOverlay.css';

type GameOverlayProps = {
  isGameOver: boolean;
  isWon: boolean;
  onRestart: () => void;
};

export const GameOverlay = ({
  isGameOver,
  isWon,
  onRestart,
}: GameOverlayProps) => {
  if (!isGameOver && !isWon) return null;

  return (
    <div className="game-overlay">
      <div className="overlay-message">
        {isWon && <p className="win-message">You win!</p>}
        {isGameOver && <p className="game-over-message">Game over!</p>}
        <button type="button" className="try-again-button" onClick={onRestart}>
          Try again
        </button>
      </div>
    </div>
  );
};
