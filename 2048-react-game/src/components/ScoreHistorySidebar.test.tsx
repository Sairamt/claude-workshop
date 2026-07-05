import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ScoreHistorySidebar } from './ScoreHistorySidebar';
import * as scoreHistoryUtils from '../utils/scoreHistory';

jest.mock('../utils/scoreHistory');

const mockHistoryData = [
  {
    id: '1',
    score: 5000,
    date: '2026-07-02T10:00:00.000Z',
    tiles: 512,
    won: true,
  },
  {
    id: '2',
    score: 3000,
    date: '2026-07-01T10:00:00.000Z',
    tiles: 256,
    won: false,
  },
];

describe('ScoreHistorySidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (scoreHistoryUtils.loadHistory as jest.Mock).mockReturnValue(
      mockHistoryData
    );
  });

  it('should render the sidebar', () => {
    render(<ScoreHistorySidebar />);
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(screen.getByText('History')).toBeInTheDocument();
  });

  it('should display history entries', () => {
    render(<ScoreHistorySidebar />);
    expect(screen.getByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('3,000')).toBeInTheDocument();
  });

  it('should show won star for winning games', () => {
    render(<ScoreHistorySidebar />);
    expect(screen.getByLabelText('Won')).toBeInTheDocument();
  });

  it('should show empty message when no history', () => {
    (scoreHistoryUtils.loadHistory as jest.Mock).mockReturnValue([]);
    render(<ScoreHistorySidebar />);
    expect(screen.getByText('No games yet.')).toBeInTheDocument();
  });

  it('should not show clear button when history is empty', () => {
    (scoreHistoryUtils.loadHistory as jest.Mock).mockReturnValue([]);
    render(<ScoreHistorySidebar />);
    expect(screen.queryByText('Clear')).not.toBeInTheDocument();
  });

  it('should show clear button when history exists', () => {
    render(<ScoreHistorySidebar />);
    expect(screen.getByText('Clear')).toBeInTheDocument();
  });

  it('should clear history when confirmed', async () => {
    const mockClear = scoreHistoryUtils.clearHistory as jest.Mock;
    window.confirm = jest.fn(() => true);

    render(<ScoreHistorySidebar />);
    fireEvent.click(screen.getByText('Clear'));

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalledWith(
        'Are you sure you want to clear the score history?'
      );
      expect(mockClear).toHaveBeenCalled();
    });
  });

  it('should not clear history when cancelled', async () => {
    const mockClear = scoreHistoryUtils.clearHistory as jest.Mock;
    window.confirm = jest.fn(() => false);

    render(<ScoreHistorySidebar />);
    fireEvent.click(screen.getByText('Clear'));

    await waitFor(() => {
      expect(mockClear).not.toHaveBeenCalled();
    });
  });

  it('should handle load errors gracefully', () => {
    (scoreHistoryUtils.loadHistory as jest.Mock).mockImplementation(() => {
      throw new Error('Storage error');
    });
    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    render(<ScoreHistorySidebar />);

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
