# Plan: Fishcatcher Game App

**Created**: 2026-07-04 | **Effort**: ~18h | **Complexity**: Medium

## 1. Objective

**Goal**: Create a standalone React canvas-based fishing game where players catch fish within time limits

**Why**: Build an engaging browser game with canvas animation, timer mechanics, and score tracking using modern React patterns

**Success**:
- Player can cast bait by clicking on pond area
- 10 fish swim randomly in pond with smooth animations
- 10-second countdown timer per catch attempt (starts when bait placed)
- Fish caught when player clicks and fish is within distance threshold of bait
- Score tracking with localStorage persistence
- Game ends when all fish caught or player misses too many attempts

## 2. Approach

**Architecture**: Standalone React SPA with canvas-based rendering, following patterns from `/workshop/2048-react-game`

### From EPCC_EXPLORE.md

**Patterns to follow**:
- Custom hook `useFishcatcher()` for game state (based on `useGame()` pattern from exploration)
- Functional components with TypeScript props interfaces
- Co-located CSS files with components
- LocalStorage utilities with error handling for score persistence
- Jest + @testing-library/react for testing

**Constraints to respect**:
- TypeScript strict mode required
- Airbnb style guide + ESLint + Prettier
- Must write unit tests for all utilities and components
- Dev server on port 3000 with `*.cloudfront.net` allowed hosts
- Error handling required for localStorage operations

### Technical Stack

- **Framework**: React 18.2.0 with TypeScript 5.2.2 (strict mode)
- **Build Tool**: Vite 5.2.0
- **Testing**: Jest 29.7.0 + @testing-library/react
- **Linting**: ESLint (Airbnb) + Prettier
- **Rendering**: HTML5 Canvas API with requestAnimationFrame

### Key Technical Decisions

**Canvas rendering strategy**:
- Single canvas element sized to pond dimensions (800x600px recommended)
- Game loop using `requestAnimationFrame` for 60fps animations
- Clear and redraw entire canvas each frame
- Separate game state updates from rendering logic
- **Rationale**: Standard canvas game pattern, performant, clean separation of concerns

**Game state management**:
- Custom hook `useFishcatcher()` centralizes all game state
- Fish positions tracked as array of objects: `{id, x, y, vx, vy, caught}`
- Bait state: `{x, y, active, castTime}`
- Timer state: countdown from 10s when bait active
- **Rationale**: Follows proven pattern from 2048 game, testable, React-idiomatic

**Control scheme** (from user clarification):
- Click on pond area to cast bait from boat position
- Player clicks again when fish is near bait to attempt catch
- Fish caught if within 50px threshold at click time
- **Rationale**: Simple, intuitive, works on desktop and touch devices

**Fish AI** (from user clarification):
- Fish swim in random patterns with velocity vectors
- Update position each frame: `x += vx`, `y += vy`
- Bounce off pond edges
- No attraction to bait (player must time placement)
- **Rationale**: Keeps game challenging, simpler implementation, predictable behavior

**Timer behavior** (from user clarification):
- 10-second countdown starts when bait placed
- Timer resets after successful catch or timeout
- Max 10 fish to catch total
- **Rationale**: Per-attempt timer adds tension, allows multiple attempts

### Project Structure

```
/workshop/fishcatcher-game/
├── package.json            # Dependencies (copy from 2048-react-game)
├── tsconfig.json           # TypeScript config (copy with canvas DOM types)
├── vite.config.ts          # Vite config (port 3000, cloudfront hosts)
├── .eslintrc.cjs           # ESLint config (Airbnb)
├── jest.config.js          # Jest config
├── index.html              # Entry HTML
├── src/
│   ├── main.tsx            # React entry point
│   ├── App.tsx             # Main app container
│   ├── App.css             # App styles
│   ├── index.css           # Global styles
│   ├── setupTests.ts       # Jest setup
│   ├── components/
│   │   ├── PondCanvas.tsx         # Main canvas component
│   │   ├── PondCanvas.css
│   │   ├── Header.tsx             # Score, fish count, timer display
│   │   ├── Header.css
│   │   ├── GameOverlay.tsx        # Win/lose overlay (reuse pattern)
│   │   ├── GameOverlay.css
│   │   ├── Instructions.tsx       # How to play
│   │   ├── Instructions.css
│   │   ├── Leaderboard.tsx        # High scores (reuse pattern)
│   │   ├── Leaderboard.css
│   │   └── index.ts               # Barrel exports
│   ├── hooks/
│   │   ├── useFishcatcher.ts      # Main game state hook
│   │   └── useFishcatcher.test.ts
│   ├── utils/
│   │   ├── fishLogic.ts           # Fish movement, collision detection
│   │   ├── fishLogic.test.ts
│   │   ├── canvasRenderer.ts      # Drawing functions (pond, boat, fish, bait)
│   │   ├── canvasRenderer.test.ts
│   │   ├── leaderboard.ts         # LocalStorage for scores (reuse pattern)
│   │   └── leaderboard.test.ts
│   └── types/
│       ├── game.ts                # Fish, Bait, GameState types
│       └── leaderboard.ts         # Score entry types
└── README.md
```

### Integration Points

- **LocalStorage**: Persist high scores (key: `fishcatcher-leaderboard`)
- **Canvas 2D Context**: HTML5 Canvas API for rendering
- **Browser APIs**: `requestAnimationFrame`, `Date.now()` for timing

### Trade-offs

**Decision: New standalone app vs. integrate into 2048-react-game**
- **Chosen**: New standalone app in `/workshop/fishcatcher-game/`
- **Rationale**: 
  - Separate concerns (different game mechanics)
  - User specified "create new folder for the app"
  - Easier to test and deploy independently
  - Can reuse config files but keep games separate
- **Alternative considered**: Add as route in 2048 game (rejected: adds complexity, unnecessary coupling)

**Decision: Canvas vs. React components for rendering**
- **Chosen**: HTML5 Canvas with game loop
- **Rationale**:
  - User specifically requested "canvas of pond"
  - Better performance for 10 animated fish (60fps updates)
  - Natural fit for continuous animation
  - Standard for browser games
- **Alternative considered**: CSS animations with React components (rejected: less control, harder to manage collision detection)

**Decision: Mock canvas in tests vs. integration tests**
- **Chosen**: Mock canvas context for unit tests, separate game logic from rendering
- **Rationale**:
  - Canvas rendering is hard to test (no visual output in Jest)
  - Test game logic (collision, timer, score) separately from rendering
  - Mock canvas context for component mounting tests
- **Alternative considered**: E2E tests only (rejected: too slow, harder to debug)

## 3. Tasks

### Phase 1: Project Setup (~3h)

1. **Create project directory and copy config files** (0.5h)
   - Create `/workshop/fishcatcher-game/` directory
   - Copy `package.json`, `tsconfig.json`, `vite.config.ts`, `.eslintrc.cjs` from 2048-react-game
   - Update package.json name to "fishcatcher-game"
   - Create `jest.config.js` for canvas mocking
   - Dependencies: None | Risk: Low

2. **Set up project structure** (0.5h)
   - Create directory tree: `src/`, `src/components/`, `src/hooks/`, `src/utils/`, `src/types/`
   - Create `index.html` entry file
   - Create `src/main.tsx` with React render
   - Create `src/setupTests.ts` with canvas mocks
   - Dependencies: Task 1 | Risk: Low

3. **Install dependencies and verify setup** (1h)
   - Run `npm install` in fishcatcher-game directory
   - Create basic `App.tsx` with "Hello Fishcatcher" text
   - Run `npm run dev` and verify app loads on port 3000
   - Run `npm run typecheck` and verify no errors
   - Run `npm run lint` and verify no errors
   - Dependencies: Task 2 | Risk: Low

4. **Create type definitions** (1h)
   - `src/types/game.ts`: Fish, Bait, GameState, Position types
   - `src/types/leaderboard.ts`: LeaderboardEntry type
   - Add JSDoc comments for all types
   - Dependencies: Task 2 | Risk: Low

### Phase 2: Core Game Logic (~6h)

5. **Implement fish movement logic** (2h)
   - `src/utils/fishLogic.ts`: 
     - `createFish()` - generate fish with random position/velocity
     - `updateFishPosition()` - move fish, handle edge bouncing
     - `initializeFishes()` - create array of 10 fish
   - Write unit tests in `fishLogic.test.ts`:
     - Test fish creation with valid bounds
     - Test position updates
     - Test edge collision detection and velocity reversal
   - Dependencies: Task 4 | Risk: Medium (edge collision logic can be tricky)

6. **Implement bait and collision detection** (2h)
   - `src/utils/fishLogic.ts`:
     - `castBait()` - place bait from boat position to click position
     - `checkCatch()` - distance-based collision detection (50px threshold)
     - `removeCaughtFish()` - remove fish from array by id
   - Write unit tests:
     - Test bait casting calculations
     - Test collision detection at various distances
     - Test fish removal
   - Dependencies: Task 5 | Risk: Medium (collision detection threshold tuning)

7. **Implement timer logic** (1h)
   - `src/utils/fishLogic.ts`:
     - `startTimer()` - return start timestamp
     - `getRemainingTime()` - calculate seconds remaining (10s countdown)
     - `isTimerExpired()` - check if 10s elapsed
   - Write unit tests using Jest fake timers:
     - Test timer countdown
     - Test expiration detection
   - Dependencies: Task 4 | Risk: Low

8. **Create leaderboard utilities** (1h)
   - Copy and adapt `leaderboard.ts` from 2048-react-game
   - Update for fishcatcher scoring: `{id, score, fishCaught, date}`
   - Add `loadLeaderboard()`, `saveLeaderboard()`, `addLeaderboardEntry()`, `clearLeaderboard()`
   - Copy and adapt tests from 2048-react-game
   - Dependencies: Task 4 | Risk: Low (reusing proven pattern)

### Phase 3: Game State Hook (~3h)

9. **Create useFishcatcher hook - state and actions** (2h)
   - `src/hooks/useFishcatcher.ts`:
     - State: `fishes[]`, `bait`, `score`, `bestScore`, `fishCaught`, `timerStart`, `isGameOver`, `isWon`
     - Actions: `castBait(x, y)`, `attemptCatch(x, y)`, `resetGame()`
     - Load bestScore from localStorage on init
   - Add keyboard/mouse event listeners in useEffect
   - Dependencies: Tasks 5, 6, 7 | Risk: Medium (complex state interactions)

10. **Add game loop and timer management to hook** (1h)
    - Use `useEffect` with `requestAnimationFrame` to update fish positions
    - Update timer countdown state each frame
    - Auto-expire bait when timer hits 0
    - Check win condition (all 10 fish caught)
    - Check lose condition (if implementing miss limit)
    - Save to leaderboard on game end
    - Dependencies: Task 9 | Risk: Medium (timer synchronization with game loop)

### Phase 4: Canvas Rendering (~3h)

11. **Create canvas renderer utility** (1.5h)
    - `src/utils/canvasRenderer.ts`:
      - `drawPond(ctx, width, height)` - blue rectangle with border
      - `drawBoat(ctx, x, y)` - simple boat shape at top
      - `drawFish(ctx, fish)` - orange oval with tail
      - `drawBait(ctx, bait)` - small circle, different color when active
      - `drawTimer(ctx, timeRemaining, x, y)` - countdown text overlay
      - `clearCanvas(ctx, width, height)` - clear for next frame
    - Mock canvas context in tests, verify function calls
    - Dependencies: Task 4 | Risk: Low (pure drawing functions)

12. **Create PondCanvas component** (1.5h)
    - `src/components/PondCanvas.tsx`:
      - Use `useRef<HTMLCanvasElement>` for canvas element
      - Accept props: `fishes`, `bait`, `timerRemaining`, `onCanvasClick`
      - Use `useEffect` to set up canvas context
      - Use `useEffect` with `requestAnimationFrame` for render loop
      - Call renderer functions each frame
      - Handle canvas click events (convert to pond coordinates)
      - Cleanup animation frame on unmount
    - Create co-located CSS for canvas sizing
    - Dependencies: Tasks 10, 11 | Risk: Medium (game loop + React integration)

### Phase 5: UI Components (~2h)

13. **Create Header component** (0.5h)
    - Copy and adapt Header from 2048-react-game
    - Display: score, best score, fish caught count (X/10), timer
    - Add restart button calling `resetGame()`
    - Create co-located CSS
    - Dependencies: None | Risk: Low

14. **Create GameOverlay component** (0.5h)
    - Copy and adapt GameOverlay from 2048-react-game
    - Show on `isGameOver` or `isWon`
    - Display: final score, fish caught, win/lose message
    - Restart button
    - Create co-located CSS
    - Dependencies: None | Risk: Low

15. **Create Instructions and Leaderboard components** (1h)
    - Copy and adapt Leaderboard from 2048-react-game
    - Create Instructions component with game rules
    - Create co-located CSS
    - Dependencies: Task 8 | Risk: Low

### Phase 6: Integration and Polish (~1h)

16. **Integrate all components in App.tsx** (0.5h)
    - Import and use `useFishcatcher()` hook
    - Render Header, PondCanvas, GameOverlay, Instructions, Leaderboard
    - Wire up all props and callbacks
    - Add app-level CSS (layout, fonts, colors)
    - Dependencies: Tasks 10, 12, 13, 14, 15 | Risk: Low

17. **Final testing and verification** (0.5h)
    - Run full test suite: `npm run test`
    - Run typecheck: `npm run typecheck`
    - Run linter: `npm run lint`
    - Manual playtesting: catch all 10 fish, verify timer, verify scoring
    - Test on browser (check canvas renders, responsive to clicks)
    - Dependencies: Task 16 | Risk: Low

**Total estimated effort**: ~18 hours

## 4. Quality Strategy

### Tests

**Unit tests** (target >80% coverage):
- `fishLogic.test.ts`: Fish creation, movement, collision detection, timer functions
- `canvasRenderer.test.ts`: Mock canvas context, verify draw calls with correct parameters
- `leaderboard.test.ts`: LocalStorage operations, sorting, edge cases
- `useFishcatcher.test.ts`: Hook state updates, action handlers (using @testing-library/react-hooks)

**Component tests**:
- `PondCanvas.test.tsx`: Mounts without error, handles click events, cleanup on unmount
- `Header.test.tsx`: Displays score/timer correctly, restart button works
- `GameOverlay.test.tsx`: Conditional rendering, displays correct message
- `Leaderboard.test.tsx`: Loads and displays scores

**Edge cases to test**:
- Fish bouncing at pond edges (corner cases)
- Timer expiration exactly at catch moment
- Clicking outside pond bounds
- Rapid clicking (prevent double-catching)
- LocalStorage errors (quota exceeded, disabled)
- Canvas context unavailable (null check)

**Mocking strategy**:
- Mock canvas context: `{ clearRect: jest.fn(), fillRect: jest.fn(), beginPath: jest.fn(), ... }`
- Mock localStorage: `localStorage.clear()` in `beforeEach`
- Mock requestAnimationFrame: Use Jest fake timers where needed
- Mock Date.now: Jest fake timers for timer tests

### Validation

**Acceptance criteria**:
1. ✅ 10 fish swim randomly in pond with smooth animation (60fps)
2. ✅ Player clicks pond to cast bait from boat
3. ✅ 10-second countdown starts when bait placed
4. ✅ Player clicks when fish near bait (within 50px) to catch
5. ✅ Successful catch: fish removed, score incremented, bait reset
6. ✅ Timer expiry: bait removed, can cast again
7. ✅ Game ends when all 10 fish caught (win) or other end condition
8. ✅ Score persists in localStorage as best score
9. ✅ Leaderboard displays top 10 scores
10. ✅ All TypeScript strict mode checks pass
11. ✅ All ESLint rules pass (Airbnb style guide)
12. ✅ All tests pass with >80% coverage

**Manual testing checklist**:
- [ ] Canvas renders at 800x600px with blue pond
- [ ] Boat visible at top of pond
- [ ] 10 fish swimming in different random patterns
- [ ] Click pond area casts bait (visible circle appears)
- [ ] Timer countdown displays and counts from 10 to 0
- [ ] Clicking near fish (<50px) catches it (fish disappears, score increases)
- [ ] Timer expiration removes bait
- [ ] Can cast bait again after catch or expiry
- [ ] Game ends after catching all 10 fish
- [ ] Win overlay displays with final score
- [ ] Restart button works correctly
- [ ] Best score persists across page refreshes
- [ ] Leaderboard shows top scores
- [ ] No console errors during gameplay

## 5. Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Canvas rendering performance <60fps with 10 fish | Medium | Low | Use simple shapes (ovals, circles), optimize draw calls, test on slower devices |
| Collision detection feels unresponsive or inaccurate | High | Medium | Tune 50px threshold based on playtesting, add visual feedback (circle around bait), test edge cases |
| Timer synchronization issues (drift, inaccurate countdown) | Medium | Medium | Use `Date.now()` for accurate time delta, not frame counting. Test with Jest fake timers |
| Fish getting stuck in corners or overlapping | Low | Medium | Add bounce angle variation, test edge collision thoroughly, add min separation distance if needed |
| Canvas not rendering in tests | Low | High | Expected - mock canvas context for tests, test game logic separately from rendering |
| TypeScript strict mode errors with canvas API | Medium | Low | Use proper types: `HTMLCanvasElement`, `CanvasRenderingContext2D \| null`, check null before use |
| localStorage quota exceeded or disabled | Low | Low | Wrap in try-catch, gracefully degrade (no leaderboard), log error, continue game |

### Assumptions

- **Canvas size**: 800x600px fits in most browser viewports without scrolling
- **Performance**: Modern browsers can handle 10 simple shapes at 60fps
- **Control scheme**: Mouse clicks are sufficient (no keyboard controls needed for v1)
- **Fish count**: 10 fish provides good challenge without overwhelming player
- **Catch threshold**: 50px distance feels fair with playtesting
- **Timer duration**: 10 seconds per attempt is sufficient to aim and catch
- **No miss limit**: Player can attempt catching indefinitely until all fish caught (can add miss limit in future)

### Out of Scope (V1)

- Multiplayer or leaderboard syncing across devices
- Mobile touch optimization (works but not optimized)
- Sound effects or background music
- Multiple difficulty levels (fish speed, timer duration)
- Power-ups or special fish types
- Fishing rod animation (using simple bait circle for v1)
- Complex fish AI (attraction to bait, schooling behavior)
- Save/load game state mid-session
- Achievements or progression system

---

## Next Steps

1. **User approval**: Review this plan and confirm approach
2. **Begin implementation**: Start with Phase 1 (Project Setup)
3. **Iterative development**: Complete phases in order, test after each task
4. **Quality gates**: Run typecheck, lint, and tests after each phase
5. **Final verification**: Manual playtesting before considering complete

**Ready to implement?** Let me know if you'd like to adjust any decisions or approach before I proceed with `/epcc-code`.
