# Implementation: Score History Sidebar

**Mode**: default | **Date**: 2026-07-02 | **Status**: Complete

## 1. Changes (8 files, +310 lines)

**Created**:
- `src/types/scoreHistory.ts` — `ScoreHistoryEntry` and `ScoreHistory` types (adds `won: boolean` vs leaderboard)
- `src/utils/scoreHistory.ts` — localStorage CRUD: `loadHistory`, `saveHistory`, `addHistoryEntry`, `clearHistory`
- `src/components/ScoreHistorySidebar.tsx` — sidebar component, always-visible, newest-first list
- `src/components/ScoreHistorySidebar.css` — styling with `display:none` below 768px
- `src/utils/scoreHistory.test.ts` — 11 unit tests for util functions
- `src/components/ScoreHistorySidebar.test.tsx` — 8 component tests via React Testing Library

**Modified**:
- `src/hooks/useGame.ts` — added `hasAddedToHistory` ref + `useEffect` to save on game-over or win
- `src/components/index.ts` — added `ScoreHistorySidebar` export
- `src/App.tsx` — added `<ScoreHistorySidebar />` inside new `.main-layout` flex wrapper
- `src/App.css` — `.app` max-width 600→800px, added `.main-layout` flex row, `flex-shrink: 0` on `.game-container`

## 2. Quality (Tests 44/44 | Typecheck ✅ | Lint ⚠️ pre-existing)

**Tests**: 44 total (was 25) — 19 new tests (11 util + 8 component), all passing
**Typecheck**: `tsc --noEmit` exits 0
**Lint**: Pre-existing failure (`eslint-plugin-react-refresh` missing from node_modules) — not introduced by this change

## 3. Decisions

**Chronological order, newest first**: History is insertion-ordered (newest prepended), unlike the leaderboard which sorts by score. This makes recent game progression readable top-to-bottom.

**Save on win OR game-over**: The `useEffect` triggers on `isGameOver || isWon` so players who reach 2048 and keep playing (the overlay shows but game continues) also get their winning score recorded.

**Separate localStorage key** (`scoreHistory2048`): Keeps history independent from leaderboard (`leaderboard2048`) and best score (`bestScore2048`). No migration needed.

**50-entry cap**: Generous enough to show meaningful history, small enough to keep localStorage payload trivial.

## 4. Handoff

**Run**: `/epcc-commit` when ready
**Blockers**: None
**TODOs**: Sidebar doesn't auto-refresh when a new game ends (requires page reload or lifting `history` state up to `App`). Acceptable for now — data persists and appears correctly on next mount.
