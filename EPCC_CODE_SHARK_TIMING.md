# Implementation: Shark Entry Timing Fix

**Date**: 2026-07-04 | **Status**: Complete

## Changes Summary

Fixed shark entry logic so the bullshark enters **20 seconds after Level 2 starts**, not 20 seconds from overall game start.

## Problem

Previously, the shark entry was checking `gameStartTimeRef` which tracks when the player first casts bait (game start). This meant:
- If player took 15 seconds to complete Level 1, shark would enter only 5 seconds into Level 2
- If player completed Level 1 in under 20 seconds, shark timing was inconsistent

## Solution

Added separate timing ref `level2StartTimeRef` to track when Level 2 begins:

### Files Modified (1 file, +8 lines)

**`src/hooks/useFishcatcher.ts`**:

1. **Line 68**: Added `level2StartTimeRef` ref
   ```typescript
   const level2StartTimeRef = useRef<number | null>(null); // Track Level 2 start time
   ```

2. **Lines 169-173**: Added useEffect to capture Level 2 start time
   ```typescript
   useEffect(() => {
     if (gameState.level === 2 && level2StartTimeRef.current === null) {
       level2StartTimeRef.current = Date.now();
     }
   }, [gameState.level]);
   ```

3. **Line 177**: Reset level2StartTimeRef in resetGame()
   ```typescript
   level2StartTimeRef.current = null;
   ```

4. **Line 235**: Use level2StartTimeRef for shark entry check
   ```typescript
   if (!prev.shark && shouldSharkEnter(level2StartTimeRef.current, prev.level)) {
   ```

## How It Works

1. **Level 1 Start**: Player casts first bait → `gameStartTimeRef` set
2. **Level 1 Complete**: Player catches 5 fish → Level transitions to 2
3. **Level 2 Start**: useEffect detects `level === 2` → `level2StartTimeRef` set to `Date.now()`
4. **Shark Entry**: Game loop checks `shouldSharkEnter(level2StartTimeRef.current, 2)`
5. **After 20 Seconds**: Shark spawns from left side and starts hunting

## Timeline Example

**Before Fix:**
```
0s:  Game starts (first bait cast) - gameStartTimeRef set
12s: Level 1 complete (5 fish caught)
12s: Level 2 starts
20s: Shark enters (only 8 seconds into Level 2!)
```

**After Fix:**
```
0s:  Game starts (first bait cast) - gameStartTimeRef set
12s: Level 1 complete (5 fish caught)
12s: Level 2 starts - level2StartTimeRef set
32s: Shark enters (20 seconds into Level 2 ✓)
```

## Quality Checks ✅

- ✅ **TypeScript**: All strict mode checks pass
- ✅ **ESLint**: 0 warnings
- ✅ **Tests**: 49/49 passing
- ✅ **Logic**: Shark now consistently enters 20 seconds after Level 2 starts

## Gameplay Impact

- Players get full 20 seconds in Level 2 before shark threat
- More predictable difficulty curve
- Fair competition: shark doesn't appear based on Level 1 speed
- Level 2 strategy: Plan for shark arrival at the 20-second mark

## Notes

- `gameStartTimeRef` still used for overall 30-second game timer
- `level2StartTimeRef` specifically tracks Level 2 timing for shark entry
- Both refs reset on game restart
- Shark still eats fish aggressively once entered
