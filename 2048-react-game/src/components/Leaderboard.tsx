import { useState, useEffect } from 'react';
import { LeaderboardData } from '../types/leaderboard';
import { loadLeaderboard, clearLeaderboard } from '../utils/leaderboard';
import './Leaderboard.css';

/**
 * Props for the Leaderboard component
 */
type LeaderboardProps = {
  /** Whether the leaderboard is visible */
  isOpen: boolean;
  /** Callback to close the leaderboard */
  onClose: () => void;
};

/**
 * Leaderboard component that displays top scores in a modal
 * @param props - Component props
 */
export const Leaderboard = ({ isOpen, onClose }: LeaderboardProps) => {
  const [data, setData] = useState<LeaderboardData>([]);

  useEffect(() => {
    if (isOpen) {
      try {
        const leaderboardData = loadLeaderboard();
        setData(leaderboardData);
      } catch (error) {
        console.error('Failed to load leaderboard data:', error);
        setData([]);
      }
    }
  }, [isOpen]);

  const handleClear = () => {
    try {
      if (window.confirm('Are you sure you want to clear the leaderboard?')) {
        clearLeaderboard();
        setData([]);
      }
    } catch (error) {
      console.error('Failed to clear leaderboard:', error);
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch (error) {
      console.error('Failed to format date:', error);
      return 'Unknown';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="leaderboard-overlay" onClick={onClose}>
      <div
        className="leaderboard-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="leaderboard-title"
        aria-modal="true"
      >
        <div className="leaderboard-header">
          <h2 id="leaderboard-title">Leaderboard</h2>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close leaderboard"
          >
            ×
          </button>
        </div>
        <div className="leaderboard-content">
          {data.length === 0 ? (
            <p className="empty-message">No scores yet. Start playing!</p>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Score</th>
                  <th>Max Tile</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.map((entry, index) => (
                  <tr key={entry.id}>
                    <td className="rank-cell">
                      {index + 1}
                      {index === 0 && <span className="trophy">🏆</span>}
                    </td>
                    <td className="score-cell">{entry.score.toLocaleString()}</td>
                    <td className="tile-cell">{entry.tiles}</td>
                    <td className="date-cell">{formatDate(entry.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {data.length > 0 && (
          <div className="leaderboard-footer">
            <button
              type="button"
              className="clear-button"
              onClick={handleClear}
            >
              Clear Leaderboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
