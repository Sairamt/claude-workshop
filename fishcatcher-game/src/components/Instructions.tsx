import './Instructions.css';

export const Instructions = () => {
  return (
    <div className="instructions">
      <h3>How to Play</h3>
      <ul>
        <li>
          <strong>Use arrow keys ← →</strong> to move the boat left and right
        </li>
        <li>
          <strong>Click on the pond</strong> to cast your swinging bait
        </li>
        <li>
          You have <strong>30 seconds</strong> total to catch all fish
        </li>
        <li>
          The <strong>bait swings faster</strong> like a pendulum - time your clicks!
        </li>
        <li>
          <strong>Swing area increases</strong> each time you cast - use wisely!
        </li>
        <li>
          The <strong>orange circle</strong> shows the catch area
        </li>
        <li>
          <strong>Click when a fish is near</strong> the bait to catch it
        </li>
        <li>
          Catch all <strong>5 fish</strong> to advance to Level 2!
        </li>
        <li>
          <strong>Level 2:</strong> A bullshark enters at 20 seconds and hunts fish
          aggressively
        </li>
        <li>
          <strong>Compete with the shark</strong> - catch fish before it eats them!
        </li>
        <li>
          Watch the <strong>Shark Score</strong> - if it eats all remaining fish, you
          lose!
        </li>
      </ul>
    </div>
  );
};
