# Plan: Score History Sidebar

**Created**: 2026-07-02 | **Effort**: ~4h | **Complexity**: Medium

## 1. Objective

**Goal**: Add a sidebar panel that displays the player's game history in chronological order (most recent first).

**Why**: The existing leaderboard shows only the top 10 scores sorted by rank. Score history gives players a sequential record of every game — useful for tracking improvement over time.

**Success**:
- Every completed game (game over OR win) is saved and appears in the sidebar
- Sidebar renders alongside the game board without covering it
- History persists across page reloads via localStorage

## 2. Approach

**Key distinction from leaderboard**: Score history is chronological (newest first), stores all games (capped at last 50), and lives in a separate localStorage key (`scoreHistory2048`). The existing leaderboard is untouched.

**Architecture**: Follow existing patterns from `EPCC_EXPLORE.md`:
- New `src/types/scoreHistory.ts` — type definitions (mirrors leaderboard pattern)
- New `src/utils/scoreHistory.ts` — pure localStorage CRUD functions
- New `src/components/ScoreHistorySidebar/ScoreHistorySidebar.tsx` + `.css`
- Export from `src/components/index.ts`
- `useGame.ts` — add `useEffect` to save on game end (alongside existing leaderboard save)
- `App.tsx` — render sidebar in a flex layout next to the game container

**Layout change**: `App.tsx` wraps `game-container` + `ScoreHistorySidebar` in a flex row. Sidebar is always visible (not a modal toggle), since "sidebar panel" implies persistent visibility.

**Trade-off — always-visible vs toggleable**:
- Always visible: cleaner UX, no button needed, but narrows the game area on small screens
- Toggleable: more flexible, matches the leaderboard's modal pattern, adds a button
- **Assumption**: always-visible, collapsed gracefully on narrow viewports via CSS. Can be toggled via a button if preferred — raise this before CODE phase if you want the other approach.

## 3. Tasks

**Phase 1: Data layer** (~1h)
1. Add `ScoreHistoryEntry` and `ScoreHistory` types to `src/types/scoreHistory.ts` (0.5h) | Deps: None | Risk: Low
2. Implement `scoreHistory.ts` utils: `loadHistory`, `saveHistory`, `addHistoryEntry`, `clearHistory` (0.5h) | Deps: Task 1 | Risk: Low

**Phase 2: Component** (~1.5h)
3. Create `ScoreHistorySidebar.tsx` + `ScoreHistorySidebar.css` — renders list of entries, empty state, optional clear button (1h) | Deps: Task 1 | Risk: Low
4. Export from `src/components/index.ts` (0.1h) | Deps: Task 3 | Risk: Low

**Phase 3: Integration** (~1h)
5. Update `useGame.ts` — add `useEffect` to call `addHistoryEntry` on game end, guarded by a ref (mirrors `hasAddedToLeaderboard` pattern) (0.5h) | Deps: Task 2 | Risk: Low
6. Update `App.tsx` + `App.css` — add flex layout, render `<ScoreHistorySidebar />` (0.5h) | Deps: Tasks 3, 5 | Risk: Low — layout change may need responsive tuning

**Phase 4: Tests** (~0.5h)
7. Unit tests for `scoreHistory.ts` utils (mirrors `leaderboard.test.ts` pattern) (0.25h) | Deps: Task 2 | Risk: Low
8. Component tests for `ScoreHistorySidebar` (mirrors `Leaderboard.test.tsx` pattern) (0.25h) | Deps: Task 3 | Risk: Low

**Total**: ~4h

## 4. Quality Strategy

**Tests**: Unit tests for all util functions (localStorage mock via `jest.spyOn`, matching `leaderboard.test.ts`). Component tests via React Testing Library checking render, empty state, and clear functionality.

**Validation**:
- `npm run typecheck` passes with zero errors
- `npm run lint` passes with zero warnings
- `npm test` all pass (existing 25 + new tests)
- Sidebar shows after a game ends (manual smoke test)

## 5. Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Layout breaks on narrow screens | M | Add `@media` query to hide/collapse sidebar below 768px |
| Score saved twice (leaderboard + history) on game end | L | Both use separate refs; existing pattern handles this cleanly |

**Assumptions**:
- Score history saves on both game-over AND win (not just game-over)
- Last 50 games stored (configurable constant)
- Sidebar is always visible, not a toggle modal

**Out of scope**: Filtering/searching history, exporting data, per-session stats.
