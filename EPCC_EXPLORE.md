# Exploration: Fishcatcher Game with Canvas

**Date**: 2026-07-04 | **Scope**: Medium | **Status**: ✅ Complete

## 1. Foundation (What exists)

**Tech stack**: 
- React 18.2.0 with TypeScript (strict mode enabled)
- Vite 5.2.0 as build tool and dev server
- Jest 29.7.0 + @testing-library/react for testing
- ESLint (Airbnb style guide) + Prettier for code quality

**Architecture**: React SPA with component-based architecture, custom hooks for game logic, utility modules for reusable functions

**Structure**:
- **Entry point**: `/workshop/2048-react-game/src/main.tsx` - renders React app
- **App component**: `/workshop/2048-react-game/src/App.tsx` - main game container
- **Key directories**:
  - `/src/components/` - Reusable React components with co-located CSS
  - `/src/hooks/` - Custom React hooks (game state management)
  - `/src/utils/` - Pure utility functions (game logic, localStorage)
  - `/src/types/` - TypeScript type definitions

**CLAUDE.md instructions**: 
- Use TypeScript with strict mode
- Follow Airbnb style guide with Prettier
- Destructure imports: `import { useState } from 'react'`
- Arrow functions for components/utilities
- **CRITICAL**: Always include error handling in async functions
- **MUST** write unit tests for new components and utilities
- Typecheck when done making changes
- Dev server on port 3000, allow `*.cloudfront.net` hosts

**Project Status**: Existing 2048 game in `/workshop/2048-react-game` - new fishcatcher game should be created as separate project or subdirectory

## 2. Patterns (How it's built)

### Architectural patterns

**Component structure** (`/src/components/Grid.tsx:9-29`, `/src/components/Tile.tsx:8-23`):
- Functional components with TypeScript props interfaces
- Props destructuring in component signature
- CSS Modules co-located with components (Grid.css, Tile.css)
- Export named components: `export const ComponentName = () => {}`
- **When to use**: All UI components

**Custom hooks pattern** (`/src/hooks/useGame.ts:45-154`):
- Game state management in custom hook `useGame()`
- Returns destructured state and control functions
- Uses `useCallback` for stable function references
- Uses `useEffect` for side effects (keyboard events, localStorage)
- Uses `useRef` for preventing duplicate side effects
- **When to use**: Complex stateful logic, especially game state

**State management** (`/src/hooks/useGame.ts:46-52`):
- `useState` with initializer function for complex initial state
- `setState` with updater function for computed state
- LocalStorage for persistence (best score, leaderboard, history)
- **When to use**: Component state for simple UI, custom hooks for complex game state

**Type definitions** (`/src/types/game.ts:1-19`):
- Separate type files per domain (game.ts, leaderboard.ts, scoreHistory.ts)
- Export type aliases and interfaces
- Position as nested object: `{ row: number; col: number }`
- **When to use**: All data structures, component props, function parameters

### Testing patterns

**Test framework**: Jest 29.7.0 with @testing-library/react and @testing-library/jest-dom
- **Unit tests**: `/src/utils/*.test.ts` - pure function tests
- **Component tests**: `/src/components/*.test.tsx` - React component tests
- **Test structure**: `describe` blocks for grouping, `it` for test cases
- **LocalStorage mocking**: `localStorage.clear()` in `beforeEach`
- **Console mocking**: `jest.spyOn(console, 'error').mockImplementation()` for error testing

**Example pattern** (`/src/utils/leaderboard.test.ts:10-46`):
```typescript
describe('functionName', () => {
  beforeEach(() => {
    localStorage.clear(); // Clean state
  });

  it('should handle expected behavior', () => {
    // Arrange, Act, Assert
  });

  it('should handle error gracefully', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    // Test error case
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
```

**Coverage**: No explicit target specified in project, but CLAUDE.md requires tests for all new code

### Error handling

**Pattern** (`/src/hooks/useGame.ts:19-23`, `/src/hooks/useGame.ts:102-108`):
- Try-catch blocks around localStorage operations
- `console.error()` for logging errors
- Return fallback values on error (empty array, default value)
- No UI error boundaries in existing code

**When to use**: All async operations, localStorage access, external API calls

### Animation and rendering

**CSS animations** (`/src/components/Tile.css:16-46`):
- CSS `@keyframes` for tile animations (pop, merge)
- `transition` property for smooth position changes
- Dynamic class names for state: `tile-new`, `tile-merged`
- **No canvas usage** in existing project

**Position-based rendering** (`/src/components/Tile.css:48-63`):
- CSS classes for absolute positioning: `.tile-position-{row}-{col}`
- `transform: translate(x, y)` for positioning
- **When to use**: Grid-based games with discrete positions

### File organization

**Co-location pattern**:
- Component + CSS in same directory: `Grid.tsx` + `Grid.css`
- Test files adjacent: `leaderboard.ts` + `leaderboard.test.ts`
- Barrel exports: `/src/components/index.ts`

**Naming conventions**:
- PascalCase for components: `GameOverlay.tsx`
- camelCase for utilities: `gameLogic.ts`
- camelCase for hooks: `useGame.ts`
- Suffix `.test.ts` or `.test.tsx` for tests

## 3. Constraints (What limits decisions)

### Technical

**Language/Framework**:
- TypeScript 5.2.2 with strict mode (`strict: true`)
- React 18.2.0 (functional components only in existing code)
- Target: ES2020
- DOM types required for canvas: `lib: ["ES2020", "DOM", "DOM.Iterable"]`

**Build system**:
- Vite dev server on port 3000
- Must allow `*.cloudfront.net` hosts (Vite config)
- Build command: `npm run build` (TypeScript compile + Vite build)

**Canvas for fishcatcher game**:
- No existing canvas usage in project - new pattern required
- Must use HTML5 Canvas API with TypeScript types
- Need `useRef<HTMLCanvasElement>` for canvas element
- Animation with `requestAnimationFrame` for smooth rendering

### Quality

**Code quality tools**:
- ESLint with Airbnb config (strict rules)
- Prettier for formatting
- TypeScript compiler with strict checks
- Commands: `npm run lint`, `npm run typecheck`

**Testing requirements** (from CLAUDE.md):
- **MUST** write unit tests for new components and utilities
- Test framework: Jest + @testing-library/react
- Command: `npm run test`
- Canvas testing: May need mocking for canvas context

**Type safety**:
- No `any` types (strict mode)
- Explicit return types recommended
- Props interfaces required

### Security

**Input validation**: 
- No explicit validation patterns in existing code
- Should validate user input for fishcatcher game controls

**LocalStorage safety**:
- Try-catch around all localStorage access
- JSON parsing with error handling
- No sensitive data stored (scores only)

### Operational

**Development**:
- Dev server: `npm run dev`
- Port: 3000 (configured in vite.config.ts)
- Hot module replacement enabled

**CI/CD**: 
- No CI/CD configuration visible in project
- Quality gates: typecheck + lint + test before commit

## 4. Reusability (What to leverage)

### Similar implementations

**Game structure pattern** (`/src/App.tsx:10-50`):
- Main App component with:
  - Custom hook for game state: `const { state, actions } = useGame()`
  - Header with score display
  - Game canvas/grid container
  - Overlay for game over/win states
  - Instructions section
  - Additional UI (leaderboard, history)

**Game state hook pattern** (`/src/hooks/useGame.ts:45-154`):
- State: board/game data, score, bestScore, isGameOver, isWon
- Actions: move/interact, resetGame
- Side effects: keyboard listeners, localStorage persistence
- **Reuse this structure** for fishcatcher hook

**LocalStorage utilities** (`/src/utils/leaderboard.ts`, `/src/utils/scoreHistory.ts`):
- Load/save/clear pattern with error handling
- JSON serialization
- **Reuse for fishcatcher scores**

### Reusable components

**Header component** (`/src/components/Header.tsx`):
- Score display with current and best score
- Restart button
- **Adapt for fishcatcher**: Show timer, fish count, score

**GameOverlay component** (`/src/components/GameOverlay.tsx`):
- Conditional rendering based on game state
- Win/lose messages
- Restart option
- **Reuse as-is** for fishcatcher game over state

**Leaderboard component** (`/src/components/Leaderboard.tsx`):
- Modal with top scores
- **Reuse as-is** or adapt for fish count tracking

### Learnings

**What worked**:
- Custom hook pattern isolates game logic from UI
- LocalStorage utilities with error handling are robust
- CSS animations for smooth visual feedback
- TypeScript types prevent runtime errors

**What to avoid**:
- No inline styles (use CSS files)
- No class components (use functional + hooks)
- No direct DOM manipulation (use React refs)

**For canvas game**:
- Need new pattern: `useEffect` with `requestAnimationFrame` for animation loop
- Canvas must be cleared and redrawn each frame
- Separate rendering logic from game state updates
- Use refs for canvas element and animation frame ID

## 5. Handoff (What's next)

### For PLAN

**Key constraints to follow**:
- TypeScript strict mode - all types explicit
- Must write unit tests for all new code
- Follow Airbnb style guide (enforced by ESLint)
- Co-locate CSS with components
- Use custom hooks for complex state
- Error handling required for all localStorage/async operations

**Existing patterns to follow**:
- Custom hook for game state management
- Component structure from existing game
- LocalStorage utilities for persistence
- Testing patterns from existing tests

**Architecture decisions needed**:
- Create new game as separate project or integrate into existing?
- Canvas rendering strategy (game loop structure)
- Fish animation approach (sprite-based vs parametric)
- Control scheme (keyboard, mouse, touch?)
- Timer implementation (countdown vs elapsed time)

**Game-specific requirements from prompt**:
- Canvas pond with fishing boat
- 10 animated fish in pond
- Bait placement on rod
- Catch mechanic when fish approaches
- 10 second timer per catch attempt
- Score tracking
- Maximum 10 fish total

### For CODE

**Tools to use**:
- Dev server: `npm run dev` (port 3000)
- Linter: `npm run lint`
- Type checker: `npm run typecheck`
- Test runner: `npm run test`
- Build: `npm run build`

**Required for canvas game**:
- `useRef<HTMLCanvasElement>()` for canvas element
- `useEffect` for canvas setup and animation loop
- `requestAnimationFrame` for smooth rendering (60fps)
- Canvas 2D context: `canvas.getContext('2d')`
- Clear canvas each frame: `ctx.clearRect(0, 0, width, height)`

**Game loop structure needed**:
```typescript
useEffect(() => {
  const canvas = canvasRef.current;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  let animationId: number;
  
  const gameLoop = (timestamp: number) => {
    // Update game state
    // Clear canvas
    // Render frame
    animationId = requestAnimationFrame(gameLoop);
  };
  
  animationId = requestAnimationFrame(gameLoop);
  return () => cancelAnimationFrame(animationId);
}, [dependencies]);
```

### For COMMIT

**Quality gates before commit**:
1. `npm run typecheck` - must pass with no errors
2. `npm run lint` - must pass with no errors  
3. `npm run test` - all tests must pass
4. Coverage: Test all new utilities and components

**Security checks**:
- No sensitive data in localStorage
- Validate all user inputs
- No XSS vulnerabilities in dynamic content

**Performance checks**:
- Canvas renders at 60fps
- No memory leaks in animation loop
- Efficient fish animation (avoid excessive calculations)

### Gaps

**Unclear areas requiring clarification**:
1. **Project structure**: Create new React app or add to existing 2048-react-game?
2. **Game assets**: Use CSS drawings or image assets for boat/fish?
3. **Control scheme**: Keyboard only, or mouse/touch for bait placement?
4. **Timer behavior**: Does timer reset for each fish or count down for entire game?
5. **Catch mechanic**: What defines "fish approaches"? Distance threshold? Time window?
6. **Score calculation**: Points per fish, bonus for time remaining, penalties?
7. **Win/lose conditions**: All 10 fish caught = win? Timer expires = lose? Per-fish timer?

**Canvas-specific unknowns**:
- Fish animation style (swimming paths, speed variation)
- Bait interaction model (attraction radius, chase behavior)
- Visual design (realistic vs cartoon style)
- Collision detection algorithm (bounding boxes vs pixel-perfect)

**Testing unknowns**:
- How to test canvas rendering (snapshot testing, mock canvas context)?
- How to test animation loops (mock requestAnimationFrame)?
- How to test timer behavior (mock Date.now or use jest fake timers)?

---

## Search Strategies Used

**Project structure discovery**:
1. ✅ `ls -la /workshop` - found existing 2048-react-game
2. ✅ `find -name package.json` - identified React/TypeScript project
3. ✅ `ls -R /workshop/2048-react-game/src` - mapped directory structure

**Technology stack identification**:
1. ✅ Read package.json - React 18, Vite, Jest, TypeScript
2. ✅ Read tsconfig.json - strict mode, ES2020 target
3. ✅ Read vite.config.ts - dev server configuration

**Pattern discovery**:
1. ✅ Read App.tsx - main component structure
2. ✅ Read hooks/useGame.ts - custom hook pattern
3. ✅ Read components/Grid.tsx, Tile.tsx - component patterns
4. ✅ Read utils/gameLogic.ts - utility function patterns
5. ✅ Read *.test.ts files - testing patterns

**Canvas search**:
1. ✅ `grep -r "canvas"` - confirmed no existing canvas usage
2. ✅ Checked for animation patterns - found CSS animations only

**Configuration files**:
1. ✅ Read .eslintrc.cjs - Airbnb style guide configuration
2. ✅ Read CLAUDE.md - project-specific requirements
3. ✅ Read .claude/settings.json - model configuration

**Total files examined**: 15 key files across components, hooks, utils, types, and configuration

---

## Recommendations

**For fishcatcher game implementation**:

1. **Create as new project** in `/workshop/fishcatcher-game` (recommended) OR add as new route/mode in existing 2048 game
2. **Reuse existing infrastructure**: Vite config, ESLint, TypeScript, Jest setup
3. **Adapt existing patterns**: 
   - Custom hook `useFishcatcher()` based on `useGame()` pattern
   - Header component for score/timer display
   - GameOverlay for win/lose states
   - LocalStorage utilities for high scores
4. **New patterns needed**:
   - Canvas rendering with game loop
   - Fish AI (swimming patterns, bait attraction)
   - Timer mechanism (countdown per fish or global)
   - Collision detection (fish-bait interaction)
5. **Testing approach**:
   - Mock canvas context for rendering tests
   - Mock requestAnimationFrame for animation tests
   - Use Jest fake timers for timer tests
   - Unit test game logic separately from rendering

**Next phase**: Proceed to PLAN phase to design architecture, clarify requirements, and create implementation strategy.
