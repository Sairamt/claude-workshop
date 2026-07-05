import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Leaderboard } from './Leaderboard';
import * as leaderboardUtils from '../utils/leaderboard';

// Mock the leaderboard utilities
jest.mock('../utils/leaderboard');

const mockLeaderboardData = [
  {
    id: '1',
    score: 5000,
    date: '2026-07-01T10:00:00.000Z',
    tiles: 512,
  },
  {
    id: '2',
    score: 3000,
    date: '2026-06-30T10:00:00.000Z',
    tiles: 256,
  },
  {
    id: '3',
    score: 1000,
    date: '2026-06-29T10:00:00.000Z',
    tiles: 128,
  },
];

describe('Leaderboard', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockReturnValue(
      mockLeaderboardData
    );
  });

  it('should not render when isOpen is false', () => {
    const { container } = render(
      <Leaderboard isOpen={false} onClose={mockOnClose} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('should render when isOpen is true', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Leaderboard')).toBeInTheDocument();
  });

  it('should display leaderboard entries', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);

    expect(screen.getByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('3,000')).toBeInTheDocument();
    expect(screen.getByText('1,000')).toBeInTheDocument();
    expect(screen.getByText('512')).toBeInTheDocument();
    expect(screen.getByText('256')).toBeInTheDocument();
    expect(screen.getByText('128')).toBeInTheDocument();
  });

  it('should display trophy for first place', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);
    const trophies = screen.getAllByText('🏆');
    expect(trophies).toHaveLength(1);
  });

  it('should show empty message when no data', () => {
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockReturnValue([]);
    render(<Leaderboard isOpen onClose={mockOnClose} />);

    expect(screen.getByText('No scores yet. Start playing!')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);

    const closeButton = screen.getByLabelText('Close leaderboard');
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when overlay is clicked', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);

    const overlay = screen.getByRole('dialog').parentElement;
    if (overlay) {
      fireEvent.click(overlay);
    }

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should not close when modal content is clicked', () => {
    render(<Leaderboard isOpen onClose={mockOnClose} />);

    const modal = screen.getByRole('dialog');
    fireEvent.click(modal);

    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('should clear leaderboard when clear button is clicked and confirmed', async () => {
    const mockClearLeaderboard = leaderboardUtils.clearLeaderboard as jest.Mock;
    window.confirm = jest.fn(() => true);

    render(<Leaderboard isOpen onClose={mockOnClose} />);

    const clearButton = screen.getByText('Clear Leaderboard');
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalledWith(
        'Are you sure you want to clear the leaderboard?'
      );
      expect(mockClearLeaderboard).toHaveBeenCalled();
    });
  });

  it('should not clear leaderboard when clear is cancelled', async () => {
    const mockClearLeaderboard = leaderboardUtils.clearLeaderboard as jest.Mock;
    window.confirm = jest.fn(() => false);

    render(<Leaderboard isOpen onClose={mockOnClose} />);

    const clearButton = screen.getByText('Clear Leaderboard');
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalled();
      expect(mockClearLeaderboard).not.toHaveBeenCalled();
    });
  });

  it('should handle errors when loading leaderboard', () => {
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockImplementation(() => {
      throw new Error('Failed to load');
    });

    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    render(<Leaderboard isOpen onClose={mockOnClose} />);

    expect(consoleError).toHaveBeenCalledWith(
      'Failed to load leaderboard data:',
      expect.any(Error)
    );
    expect(screen.getByText('No scores yet. Start playing!')).toBeInTheDocument();

    consoleError.mockRestore();
  });

  it('should reload data when isOpen changes', () => {
    const { rerender } = render(
      <Leaderboard isOpen={false} onClose={mockOnClose} />
    );

    expect(leaderboardUtils.loadLeaderboard).not.toHaveBeenCalled();

    rerender(<Leaderboard isOpen onClose={mockOnClose} />);

    expect(leaderboardUtils.loadLeaderboard).toHaveBeenCalled();
  });
});
