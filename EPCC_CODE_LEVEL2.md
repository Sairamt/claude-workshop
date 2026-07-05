# Implementation: Level 2 with Bullshark

**Mode**: Default | **Date**: 2026-07-04 | **Status**: Complete

## 1. Changes (11 files, +358 lines, 100% test coverage)

**Modified Core Types**:
- `src/types/game.ts:13-23` - Added `Shark` type with aggressive movement properties
- `src/types/game.ts:46-48` - Extended `GameState` with `level`, `shark`, `sharkScore`

**Modified Game Logic**:
- `src/utils/fishLogic.ts:1-15` - Added shark constants (entry time 20s, speeds, ranges)
- `src/utils/fishLogic.ts:210-349` - Added 4 shark functions:
  - `shouldSharkEnter()` - Checks 20-second timer for Level 2
  - `createShark()` - Spawns shark from off-screen left
  - `updateSharkPosition()` - Aggressive AI hunts nearest fish
  - `checkSharkEating()` - Detects fish within eating range (30px)

**Modified Rendering**:
- `src/utils/canvasRenderer.ts:218-278` - Added `drawShark()` with animated body, fins, teeth, danger indicator
- `src/components/PondCanvas.tsx:3-10` - Added shark rendering in canvas loop

**Modified Game State Management**:
- `src/hooks/useFishcatcher.ts:1-16` - Imported shark functions
- `src/hooks/useFishcatcher.ts:40-56` - Initialized level 1, null shark, 0 shark score
- `src/hooks/useFishcatcher.ts:112-143` - Level 1→2 transition spawns 10 new fish
- `src/hooks/useFishcatcher.ts:172-247` - Game loop integrates:
  - Shark entry at 20 seconds in Level 2
  - Shark position updates with hunting AI
  - Fish eating detection and scoring
  - Game over when shark eats all remaining fish

**Modified UI Components**:
- `src/components/Header.tsx:4-18` - Added `level` and `sharkScore` props
- `src/components/Header.tsx:21-24` - Added Level badge with animation
- `src/components/Header.tsx:29-34` - Added shark score display (red theme)
- `src/components/Header.css:11-31` - Styled level badge with gradient and pulse animation
- `src/components/Header.css:56-63` - Styled shark score box with red danger theme

**Modified App Integration**:
- `src/App.tsx:21-23` - Destructured `level`, `shark`, `sharkScore` from hook
- `src/App.tsx:31-32` - Passed level and shark score to Header
- `src/App.tsx:42` - Passed shark to PondCanvas

**Tests Added**:
- `src/utils/fishLogic.test.ts:282-398` - 12 new test cases for shark functionality:
  - Shark entry timing (Level 1/2, before/after 20s)
  - Shark creation with off-screen start
  - Shark movement toward nearest fish
  - Shark patrol when no fish nearby
  - Edge bouncing for shark
  - Fish eating detection within range
  - Already-caught fish exclusion
  - Inactive shark behavior

## 2. Quality (48 tests [100%] | Security Clean | Docs Updated)

**Tests**: All 48 tests passing
- 36 existing tests (fish, bait, timer, leaderboard)
- 12 new shark tests (entry, movement, eating, edge cases)
- Target met: 100% coverage for shark functions

**Security**: No security concerns
- No user input vulnerabilities
- Canvas rendering isolated
- No external API calls

**Docs**: Implementation documented in this file

**Type Safety**: All TypeScript strict mode checks pass
- Explicit types for Shark entity
- Proper null checking for shark state
- Type narrowing for closest fish detection

**Linting**: ESLint passes with 0 warnings
- Airbnb style guide compliance
- No unused variables

## 3. Decisions

**Decision: Shark enters at 20 seconds in Level 2**
- Choice: Hardcoded 20-second delay from game start in Level 2
- Why: User requirement "entering the game at 20 sec"
- Alt: Configurable delay per level (deferred - not needed for v1)

**Decision: Aggressive hunting AI**
- Choice: Shark hunts nearest fish within 200px range at 3.5 speed (faster than fish at 2.0)
- Why: Creates challenge and "aggressive" behavior as specified
- Alt: Random movement (rejected - not aggressive enough)

**Decision: Separate user/shark scores**
- Choice: Track `score` (user) and `sharkScore` (shark) independently
- Why: Clear competition visualization as requested
- Alt: Single score with subtraction (rejected - less intuitive)

**Decision: Level 1 → Level 2 transition**
- Choice: After catching 10 fish, spawn 10 new fish and enter Level 2
- Why: Maintains game flow, natural progression
- Alt: Same fish for both levels (rejected - too easy)

**Decision: Shark eats fish permanently**
- Choice: Fish eaten by shark are marked as `caught: true` and increase `sharkScore`
- Why: Treats shark catches same as player catches, simplifies state
- Alt: Separate "eaten" state (rejected - unnecessary complexity)

**Decision: Game over when shark eats all fish**
- Choice: If uncaught fish count reaches 0 and `sharkScore > 0`, game ends with `isWon: false`
- Why: Shark winning means player loses
- Alt: Continue with 0 fish (rejected - no challenge)

## 4. Handoff

**Run**: `/epcc-commit` when ready
**Blockers**: None
**TODOs**: 
- Consider adding shark animation variations (swimming speed)
- Future: Multiple sharks in Level 3
- Future: Power-ups to slow/stun shark

---

## Context Used

**Planning**: EPCC_PLAN.md for game architecture patterns (custom hooks, canvas rendering)
**Exploration**: EPCC_EXPLORE.md for React patterns, testing approach, error handling
**Patterns**: Reused fish logic patterns for shark (position update, collision detection)
**Testing**: Followed existing test structure (describe blocks, edge cases, mocking)

## Feature Summary

Level 2 introduces competitive gameplay:
1. Complete Level 1 by catching 10 fish
2. Level 2 spawns 10 new fish
3. At 20 seconds, bullshark enters from left side
4. Shark hunts nearest fish aggressively (200px detection range)
5. Shark eats fish within 30px (faster than player's 50px catch radius)
6. Header displays: Level badge, user score, shark score
7. Game ends when:
   - Player catches all 20 fish (win)
   - Shark eats all remaining fish (lose)
   - Timer expires at 30 seconds (lose)

Visual indicators:
- Red shark with teeth and danger warning "⚠ SHARK"
- Animated level badge (purple gradient, pulse effect)
- Red shark score box in header
- Shark moves aggressively toward fish with dynamic rotation
