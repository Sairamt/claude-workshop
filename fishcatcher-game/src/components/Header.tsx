import './Header.css';

type HeaderProps = {
  score: number;
  bestScore: number;
  fishCaught: number;
  timeRemaining: number;
  onRestart: () => void;
  level: number;
  sharkScore: number;
};

export const Header = ({
  score,
  bestScore,
  fishCaught,
  timeRemaining,
  onRestart,
  level,
  sharkScore,
}: HeaderProps) => {
  const totalFish = level === 1 ? 5 : 15; // 5 in Level 1, 15 total (5+10)

  return (
    <div className="header">
      <div className="title">
        <h1>🎣 Fishcatcher</h1>
        <div className="level-badge">Level {level}</div>
      </div>
      <div className="scores">
        <div className="score-box">
          <div className="score-label">Your Score</div>
          <div className="score-value">{score}</div>
        </div>
        {level === 2 && (
          <div className="score-box shark-score">
            <div className="score-label">🦈 Shark Score</div>
            <div className="score-value">{sharkScore}</div>
          </div>
        )}
        <div className="score-box">
          <div className="score-label">Best</div>
          <div className="score-value">{bestScore}</div>
        </div>
        <div className="score-box">
          <div className="score-label">Fish Caught</div>
          <div className="score-value">{fishCaught}/{totalFish}</div>
        </div>
        {timeRemaining > 0 && (
          <div className="score-box timer-box">
            <div className="score-label">Timer</div>
            <div className="score-value timer-value">{timeRemaining}s</div>
          </div>
        )}
      </div>
      <button type="button" className="restart-button" onClick={onRestart}>
        New Game
      </button>
    </div>
  );
};
