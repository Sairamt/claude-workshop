# Exploration: 2048 React Game

**Date**: 2026-07-02 | **Scope**: Medium | **Status**: ✅ Complete

## 1. Foundation (What exists)

**Tech stack**: React 18 + TypeScript 5.2, Vite 5 (dev/build), Jest 29 + ts-jest (tests), ESLint Airbnb + Prettier

**Architecture**: React SPA with a single custom hook as the game engine. No routing, no server, no state management library.

**Structure**:
- `src/hooks/useGame.ts` — sole game state manager; exposes board, score, bestScore, isGameOver, isWon, move, resetGame
- `src/utils/gameLogic.ts` — pure functions for board manipulation (no side effects)
- `src/utils/leaderboard.ts` — localStorage CRUD for top-10 scores
- `src/components/` — Grid, Tile, Header, GameOverlay, Leaderboard (each paired with a .css file)
- `src/types/` — `game.ts` (Tile, Board, Direction, GameState), `leaderboard.ts` (LeaderboardEntry, LeaderboardData)

**Entry point**: `src/main.tsx` → `App.tsx`

## 2. Patterns (How it's built)

**State flow**:
- All game state lives in `useGame` via `useState<GameState>`
- `move()` uses `setGameState(prevState => ...)` functional updates — never reads state directly
- `isWon` is set to `true` only once (guarded by `!prevState.isWon`) to prevent repeated overlays
- Leaderboard save is triggered by a `useEffect` watching `isGameOver`, guarded by `hasAddedToLeaderboard` ref to prevent double-writes on re-render

**Board representation**: `(Tile | null)[][]` — 4×4 matrix. Tiles carry an `id` (module-level counter), `value`, `position`, and optional `mergedFrom` array (for animation hints).

**Move algorithm** (`moveBoard`): Iterates in traversal order (reversed for right/down), finds farthest free position, merges equal adjacent tiles (using a `Set<string>` of already-merged positions to prevent double-merge in one move). Returns `{ board, score, moved }`.

**Component pattern**: Arrow function components, named exports, co-located CSS modules (identity-obj-proxy in tests).

**Testing patterns**:
- `src/utils/leaderboard.test.ts` — pure unit tests mocking `localStorage` via `jest.spyOn`
- `src/components/Leaderboard.test.tsx` — React Testing Library, renders with props, queries by role/text
- Single test file per module; no `__tests__` subdirectory

**Error handling**: All localStorage access wrapped in try-catch; errors logged to console, function returns safe default.

## 3. Constraints (What limits decisions)

**Technical**:
- Grid is hardcoded to 4×4 (`GRID_SIZE = 4` in gameLogic.ts)
- Win condition is hardcoded to tile value `2048`
- Module-level `nextTileId` counter means tile IDs are not stable across page reloads (acceptable for animation keys)
- No touch/swipe support — keyboard only (`ArrowUp/Down/Left/Right`)

**Quality**:
- ESLint Airbnb config, `--max-warnings 0` (zero tolerance)
- `tsc --noEmit` typecheck is a required step before committing (per CLAUDE.md)
- Jest with `jsdom` environment; CSS imports proxied via `identity-obj-proxy`

**Operational**:
- Dev server defaults to port 3000; allowed host pattern `*.cloudfront.net` needed for cloud preview (per CLAUDE.md)
- No backend; all persistence is `localStorage` with keys `bestScore2048` and `leaderboard2048`

## 4. Reusability (What to leverage)

- `src/utils/leaderboard.ts` is a clean utility layer — new leaderboard features should extend these functions rather than accessing localStorage directly
- `src/components/index.ts` re-exports all components — new components should be added here
- `src/types/leaderboard.ts` defines `LeaderboardEntry` — extend here for new score metadata fields
- The `useGame` hook pattern is the right place to add new game mechanics (e.g., undo, timer)

## 5. Handoff (What's next)

**For PLAN**: Key constraint — no touch support yet; leaderboard is fully implemented with 25 passing tests. Any new feature should follow the hook-for-logic / pure-utils / typed-props pattern.

**For CODE**:
- Run single test file: `npm test -- --testPathPattern=leaderboard`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Dev: `npm run dev` (port 3000)

**For COMMIT**: Must pass `npm run typecheck` and `npm test` with zero failures; lint must produce zero warnings.

**Gaps**:
- No touch/swipe input — keyboard only
- No animation implementation despite `mergedFrom` and `isNew` flags being present on tiles (the data is ready, CSS transitions are not wired up)
- `LEADERBOARD_FEATURE.md` describes the leaderboard as complete; no known open bugs documented
