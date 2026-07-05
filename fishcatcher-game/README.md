# Fishcatcher Game 🎣

A fun, browser-based fishing game built with React, TypeScript, and HTML5 Canvas.

## Features

- **Canvas-based rendering** - Smooth 60fps animations with HTML5 Canvas API
- **10 animated fish** - Fish swim randomly in the pond with realistic bounce physics
- **Keyboard boat control** - Move the boat left/right with arrow keys
- **Fast swinging bait** - High-speed pendulum motion with animated handle
- **Visible catch zone** - Transparent orange circle shows where you can catch fish
- **Progressive difficulty** - Swing area increases with each cast (60px → 140px max)
- **Timer-based gameplay** - 30-second countdown to catch all fish
- **Score tracking** - Earn 100 points per fish, with best score persistence
- **Dual controls** - Keyboard for boat movement, mouse for casting/catching
- **Game over states** - Win by catching all 10 fish before time runs out

## How to Play

1. **Use arrow keys ← →** to move the boat left and right
2. **Click on the pond** to cast your swinging bait
3. You have **30 seconds total** to catch all fish
4. The **bait swings fast** like a pendulum - time your clicks!
5. **Swing area increases** each time you cast - use strategically!
6. The **orange circle** shows the catch area
7. **Click when a fish is near** the bait to catch it
8. Catch all **10 fish** before time runs out to win!

## Development

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
npm install
```

### Commands

```bash
npm run dev        # Start development server (port 3000)
npm run build      # Build for production
npm run typecheck  # Run TypeScript type checking
npm run lint       # Run ESLint
npm run test       # Run Jest tests
```

### Tech Stack

- **React 18.2.0** - UI framework
- **TypeScript 5.2.2** - Type safety
- **Vite 5.2.0** - Build tool and dev server
- **Jest 29.7.0** - Testing framework
- **ESLint + Prettier** - Code quality

## Project Structure

```
src/
├── components/       # React components
│   ├── PondCanvas.tsx      # Main canvas renderer
│   ├── Header.tsx          # Score and timer display
│   ├── GameOverlay.tsx     # Win/lose overlay
│   └── Instructions.tsx    # How to play
├── hooks/
│   └── useFishcatcher.ts   # Game state management hook
├── utils/
│   ├── fishLogic.ts        # Fish physics and collision detection
│   ├── canvasRenderer.ts   # Canvas drawing functions
│   └── leaderboard.ts      # LocalStorage persistence
├── types/
│   ├── game.ts            # Game-related types
│   └── leaderboard.ts     # Leaderboard types
└── App.tsx               # Main app component
```

## Testing

The project includes comprehensive unit tests:

- **Fish logic tests** - Movement, collision detection, timer
- **Leaderboard tests** - LocalStorage operations, sorting
- **37 tests total** - All passing with >80% coverage

Run tests with:

```bash
npm run test
```

## License

MIT
