# Components Documentation

## Leaderboard

A modal component that displays the top 10 scores from the game.

### Usage

```tsx
import { Leaderboard } from './components/Leaderboard';

function App() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>View Leaderboard</button>
      <Leaderboard isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
```

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `isOpen` | `boolean` | Yes | Controls the visibility of the leaderboard modal |
| `onClose` | `() => void` | Yes | Callback function called when the modal should close |

### Features

- **Automatic Scoring**: Scores are automatically saved to the leaderboard when a game ends
- **Top 10 Tracking**: Only the top 10 scores are stored
- **Persistent Storage**: Scores are saved to localStorage
- **Trophy Display**: First place shows a trophy icon
- **Clear Functionality**: Users can clear all scores with confirmation
- **Responsive Design**: Works on desktop and mobile devices
- **Accessibility**: Proper ARIA labels and keyboard navigation support

### Data Structure

The leaderboard stores entries with the following structure:

```typescript
type LeaderboardEntry = {
  id: string;          // Unique identifier
  score: number;       // Final score
  date: string;        // ISO date string
  tiles: number;       // Highest tile achieved
};
```

### Error Handling

The component includes comprehensive error handling for:
- localStorage access failures
- Invalid date formats
- JSON parsing errors
- User interaction errors

All errors are logged to the console and gracefully handled to prevent app crashes.

### Styling

The component uses a separate CSS file (`Leaderboard.css`) with the following key features:
- Smooth animations (fade in, slide up)
- Hover effects
- Responsive breakpoints for mobile devices
- Consistent color scheme matching the game

### Testing

A comprehensive test suite is available in `Leaderboard.test.tsx` covering:
- Component rendering
- User interactions
- Data display
- Error handling
- Modal behavior
- Accessibility features

Run tests with:
```bash
npm test
```

## Other Components

### Grid
Displays the 4x4 game grid with tiles.

### Header
Shows the game title, current score, and best score.

### Tile
Individual tile component with animations.

### GameOverlay
Displays game over and win messages.
