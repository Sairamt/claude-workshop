import { useState, useEffect } from 'react';
import { ScoreHistory } from '../types/scoreHistory';
import { loadHistory, clearHistory } from '../utils/scoreHistory';
import './ScoreHistorySidebar.css';

export const ScoreHistorySidebar = () => {
  const [history, setHistory] = useState<ScoreHistory>([]);

  useEffect(() => {
    try {
      setHistory(loadHistory());
    } catch (error) {
      console.error('Failed to load score history:', error);
    }
  }, []);

  const handleClear = () => {
    try {
      if (window.confirm('Are you sure you want to clear the score history?')) {
        clearHistory();
        setHistory([]);
      }
    } catch (error) {
      console.error('Failed to clear score history:', error);
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch (error) {
      console.error('Failed to format date:', error);
      return 'Unknown';
    }
  };

  return (
    <aside className="score-history-sidebar" aria-label="Score history">
      <div className="score-history-header">
        <h2 className="score-history-title">History</h2>
      </div>
      <div className="score-history-content">
        {history.length === 0 ? (
          <p className="score-history-empty">No games yet.</p>
        ) : (
          <ol className="score-history-list">
            {history.map((entry) => (
              <li key={entry.id} className="score-history-entry">
                <span className="score-history-score">
                  {entry.score.toLocaleString()}
                  {entry.won && (
                    <span className="score-history-won" aria-label="Won">
                      ★
                    </span>
                  )}
                </span>
                <span className="score-history-meta">
                  {entry.tiles} · {formatDate(entry.date)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      {history.length > 0 && (
        <div className="score-history-footer">
          <button
            type="button"
            className="score-history-clear"
            onClick={handleClear}
          >
            Clear
          </button>
        </div>
      )}
    </aside>
  );
};
