import { useFishcatcher } from './hooks/useFishcatcher';
import { Header, PondCanvas, GameOverlay, Instructions } from './components';
import './App.css';

const App = () => {
  const {
    fishes,
    bait,
    boatX,
    score,
    bestScore,
    fishCaught,
    timeRemaining,
    isGameOver,
    isWon,
    pondWidth,
    pondHeight,
    castBait,
    attemptCatch,
    resetGame,
    level,
    shark,
    sharkScore,
  } = useFishcatcher();

  return (
    <div className="app">
      <Header
        score={score}
        bestScore={bestScore}
        fishCaught={fishCaught}
        timeRemaining={timeRemaining}
        onRestart={resetGame}
        level={level}
        sharkScore={sharkScore}
      />
      <div className="game-container">
        <PondCanvas
          fishes={fishes}
          bait={bait}
          boatX={boatX}
          timeRemaining={timeRemaining}
          width={pondWidth}
          height={pondHeight}
          onCastBait={castBait}
          onAttemptCatch={attemptCatch}
          shark={shark}
        />
        <GameOverlay
          isGameOver={isGameOver}
          isWon={isWon}
          score={score}
          fishCaught={fishCaught}
          onRestart={resetGame}
        />
      </div>
      <Instructions />
    </div>
  );
};

export default App;
