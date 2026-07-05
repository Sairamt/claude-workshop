import './Header.css';

type HeaderProps = {
  score: number;
  bestScore: number;
  onRestart: () => void;
};

export const Header = ({ score, bestScore, onRestart }: HeaderProps) => (
  <div className="header">
    <div className="title-container">
      <h1 className="title">2048</h1>
      <div className="scores-container">
        <div className="score-container">
          <div className="score-label">SCORE</div>
          <div className="score">{score}</div>
        </div>
        <div className="score-container">
          <div className="score-label">BEST</div>
          <div className="score">{bestScore}</div>
        </div>
      </div>
    </div>
    <div className="description">
      <p>
        Join the numbers and get to the <strong>2048 tile!</strong>
      </p>
      <button type="button" className="restart-button" onClick={onRestart}>
        New Game
      </button>
    </div>
  </div>
);
