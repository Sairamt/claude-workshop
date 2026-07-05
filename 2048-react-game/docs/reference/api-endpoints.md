# API Endpoints Reference

This document covers all client-side data API operations for the 2048 React game. All data is persisted to and retrieved from `localStorage` — there is no remote HTTP server. The sections below use REST-style naming conventions to describe each logical operation, document the complete request and response contracts derived from the TypeScript types, and specify every error condition.

---

## Table of Contents

- [Storage Keys](#storage-keys)
- [TypeScript Interface Definitions](#typescript-interface-definitions)
- [Leaderboard API](#leaderboard-api)
  - [GET /leaderboard](#get-leaderboard)
  - [POST /leaderboard/entries](#post-leaderboardentries)
  - [DELETE /leaderboard](#delete-leaderboard)
  - [GET /leaderboard/qualify](#get-leaderboardqualify)
- [Score History API](#score-history-api)
  - [GET /score-history](#get-score-history)
  - [POST /score-history/entries](#post-score-historyentries)
  - [DELETE /score-history](#delete-score-history)
- [Utility Function Signatures](#utility-function-signatures)
- [Error Handling](#error-handling)
- [Capacity and Limits](#capacity-and-limits)
- [Authentication](#authentication)
- [Rate Limiting](#rate-limiting)
- [Cross-References](#cross-references)

---

## Storage Keys

| Logical Resource | `localStorage` Key  | Serialization |
|------------------|---------------------|---------------|
| Leaderboard      | `leaderboard2048`   | JSON array    |
| Score History    | `scoreHistory2048`  | JSON array    |

---

## TypeScript Interface Definitions

All request bodies and response payloads conform to the following types, defined in `src/types/`.

### Tile

```typescript
// src/types/game.ts
type Tile = {
  id: number;
  value: number;
  position: { row: number; col: number };
  mergedFrom?: Tile[];
  isNew?: boolean;
};
```

### Board

```typescript
// src/types/game.ts
type Board = (Tile | null)[][];
```

A 4×4 two-dimensional array where each cell is either a `Tile` object or `null`.

### Direction

```typescript
// src/types/game.ts
type Direction = 'up' | 'down' | 'left' | 'right';
```

### GameState

```typescript
// src/types/game.ts
type GameState = {
  board: Board;
  score: number;
  bestScore: number;
  isGameOver: boolean;
  isWon: boolean;
};
```

### LeaderboardEntry

```typescript
// src/types/leaderboard.ts
type LeaderboardEntry = {
  id: string;       // Composite timestamp: `${Date.now()}-${Math.random()}`
  score: number;    // Final game score
  date: string;     // ISO 8601 timestamp (new Date().toISOString())
  tiles: number;    // Highest tile value reached during the game
};
```

### LeaderboardData

```typescript
// src/types/leaderboard.ts
type LeaderboardData = LeaderboardEntry[];
```

An ordered array of up to 10 entries, sorted by `score` descending.

### ScoreHistoryEntry

```typescript
// src/types/scoreHistory.ts
type ScoreHistoryEntry = {
  id: string;       // Composite timestamp: `${Date.now()}-${Math.random()}`
  score: number;    // Final game score
  date: string;     // ISO 8601 timestamp (new Date().toISOString())
  tiles: number;    // Highest tile value reached during the game
  won: boolean;     // Whether the player reached the 2048 tile
};
```

### ScoreHistory

```typescript
// src/types/scoreHistory.ts
type ScoreHistory = ScoreHistoryEntry[];
```

An ordered array of up to 50 entries, sorted by `date` descending (most recent first).

---

## Leaderboard API

### GET /leaderboard

Retrieves the full leaderboard, sorted by score descending.

**Operation**: `loadLeaderboard()`
**Storage key**: `leaderboard2048`

#### Request

No parameters.

#### Response

**Content-Type**: `application/json` (logical)

```typescript
type GetLeaderboardResponse = LeaderboardData;
// LeaderboardEntry[]
```

**Example response**:

```json
[
  {
    "id": "1751500000000-0.123456789",
    "score": 24816,
    "date": "2026-07-03T14:22:00.000Z",
    "tiles": 2048
  },
  {
    "id": "1751400000000-0.987654321",
    "score": 12048,
    "date": "2026-07-02T09:11:00.000Z",
    "tiles": 1024
  }
]
```

#### Response Fields

| Field  | Type     | Description                                                       |
|--------|----------|-------------------------------------------------------------------|
| `id`   | `string` | Unique entry identifier. Composite of `Date.now()` and `Math.random()`. |
| `score`| `number` | Final numeric game score.                                         |
| `date` | `string` | ISO 8601 UTC timestamp of when the entry was recorded.            |
| `tiles`| `number` | Highest tile value achieved in the game session.                  |

#### Error Conditions

| Condition                                 | Return value | Side effect                           |
|-------------------------------------------|--------------|---------------------------------------|
| `localStorage` is unavailable             | `[]`         | `console.error` logged                |
| Stored value is not valid JSON            | `[]`         | `console.error` logged                |
| Key does not exist in `localStorage`      | `[]`         | None                                  |

---

### POST /leaderboard/entries

Creates a new leaderboard entry, inserts it into the sorted list, trims to the 10-entry cap, and persists the result.

**Operation**: `addLeaderboardEntry(score, maxTile)`
**Storage key**: `leaderboard2048`

#### Request Body

```typescript
type AddLeaderboardEntryRequest = {
  score: number;    // Required. Final game score. Must be a positive number.
  maxTile: number;  // Required. Highest tile value achieved during the game.
};
```

| Parameter | Type     | Required | Description                              |
|-----------|----------|----------|------------------------------------------|
| `score`   | `number` | Yes      | Final game score.                        |
| `maxTile` | `number` | Yes      | Highest tile value reached in the game.  |

#### Response

```typescript
type AddLeaderboardEntryResponse = LeaderboardData;
// Updated LeaderboardEntry[], sorted by score descending, max 10 entries
```

The response is the full updated leaderboard after insertion and trimming, not just the new entry.

**Example**:

```json
[
  {
    "id": "1751500000000-0.111222333",
    "score": 32768,
    "date": "2026-07-03T18:00:00.000Z",
    "tiles": 4096
  },
  {
    "id": "1751500000000-0.123456789",
    "score": 24816,
    "date": "2026-07-03T14:22:00.000Z",
    "tiles": 2048
  }
]
```

#### Sorting and Trimming Behavior

- Entries are sorted by `score` descending after every insert.
- The list is truncated to `MAX_ENTRIES = 10` after sorting, so the lowest-scoring entry is evicted if the cap is exceeded.
- A new entry with a score equal to the 10th-place entry will displace it because the sort is stable: the higher `Date.now()` timestamp in the `id` is not a tiebreaker — the new entry simply shifts the old one out of the slice.

#### Generated Fields

The following fields are generated automatically and must not be supplied by the caller:

| Field  | Generation method                                    |
|--------|------------------------------------------------------|
| `id`   | `` `${Date.now()}-${Math.random()}` ``               |
| `date` | `new Date().toISOString()`                           |

#### Error Conditions

| Condition                                   | Return value                           | Side effect              |
|---------------------------------------------|----------------------------------------|--------------------------|
| `localStorage` read fails during load       | Current persisted leaderboard (or `[]`) | `console.error` logged  |
| `localStorage.setItem` fails during save    | `void` (save is silent no-op)          | `console.error` logged   |
| Any uncaught exception during add operation | Result of `loadLeaderboard()`           | `console.error` logged  |

---

### DELETE /leaderboard

Removes the leaderboard storage key from `localStorage`, effectively resetting the leaderboard to empty.

**Operation**: `clearLeaderboard()`
**Storage key**: `leaderboard2048`

#### Request

No parameters.

#### Response

`void` — no return value.

#### Error Conditions

| Condition                                      | Return value | Side effect            |
|------------------------------------------------|--------------|------------------------|
| `localStorage.removeItem` throws               | `void`       | `console.error` logged |

---

### GET /leaderboard/qualify

Checks whether a given score is high enough to be added to the leaderboard, without modifying any data.

**Operation**: `isTopScore(score)`
**Storage key**: `leaderboard2048` (read-only)

#### Request Parameters

| Parameter | Type     | Required | Description                                     |
|-----------|----------|----------|-------------------------------------------------|
| `score`   | `number` | Yes      | The score to evaluate against the leaderboard.  |

#### Response

```typescript
type IsTopScoreResponse = boolean;
```

| Return value | Condition                                                                             |
|--------------|---------------------------------------------------------------------------------------|
| `true`       | The leaderboard has fewer than `MAX_ENTRIES = 10` entries.                            |
| `true`       | `score` is strictly greater than the lowest score currently on the leaderboard.       |
| `false`      | The leaderboard is full and `score` is less than or equal to the lowest entry's score.|

**Example**:

```typescript
isTopScore(5000); // true  — leaderboard has fewer than 10 entries
isTopScore(100);  // false — score is below all 10 existing entries
```

#### Error Conditions

| Condition                                 | Return value | Side effect            |
|-------------------------------------------|--------------|------------------------|
| `localStorage` read fails                 | `false`      | `console.error` logged |
| Any uncaught exception                    | `false`      | `console.error` logged |

---

## Score History API

### GET /score-history

Retrieves the full score history, sorted by date descending (most recent first).

**Operation**: `loadHistory()`
**Storage key**: `scoreHistory2048`

#### Request

No parameters.

#### Response

```typescript
type GetScoreHistoryResponse = ScoreHistory;
// ScoreHistoryEntry[]
```

**Example response**:

```json
[
  {
    "id": "1751500000000-0.555666777",
    "score": 8192,
    "date": "2026-07-03T20:05:00.000Z",
    "tiles": 1024,
    "won": false
  },
  {
    "id": "1751400000000-0.888999000",
    "score": 20480,
    "date": "2026-07-02T11:30:00.000Z",
    "tiles": 2048,
    "won": true
  }
]
```

#### Response Fields

| Field  | Type      | Description                                                        |
|--------|-----------|--------------------------------------------------------------------|
| `id`   | `string`  | Unique entry identifier. Composite of `Date.now()` and `Math.random()`. |
| `score`| `number`  | Final numeric game score.                                          |
| `date` | `string`  | ISO 8601 UTC timestamp of when the entry was recorded.             |
| `tiles`| `number`  | Highest tile value achieved in the game session.                   |
| `won`  | `boolean` | `true` if the player reached or exceeded a 2048 tile; `false` otherwise. |

#### Error Conditions

| Condition                                 | Return value | Side effect            |
|-------------------------------------------|--------------|------------------------|
| `localStorage` is unavailable             | `[]`         | `console.error` logged |
| Stored value is not valid JSON            | `[]`         | `console.error` logged |
| Key does not exist in `localStorage`      | `[]`         | None                   |

---

### POST /score-history/entries

Creates a new score history entry, prepends it to the list (newest first), trims to the 50-entry cap, and persists the result.

**Operation**: `addHistoryEntry(score, maxTile, won)`
**Storage key**: `scoreHistory2048`

#### Request Body

```typescript
type AddHistoryEntryRequest = {
  score: number;    // Required. Final game score.
  maxTile: number;  // Required. Highest tile value achieved during the game.
  won: boolean;     // Required. Whether the player reached the 2048 tile.
};
```

| Parameter | Type      | Required | Description                                    |
|-----------|-----------|----------|------------------------------------------------|
| `score`   | `number`  | Yes      | Final game score.                              |
| `maxTile` | `number`  | Yes      | Highest tile value reached in the game.        |
| `won`     | `boolean` | Yes      | `true` if the 2048 tile was reached.           |

#### Response

```typescript
type AddHistoryEntryResponse = ScoreHistory;
// Updated ScoreHistoryEntry[], newest-first, max 50 entries
```

The response is the full updated history after insertion and trimming, not just the new entry.

**Example**:

```json
[
  {
    "id": "1751500000000-0.444555666",
    "score": 16384,
    "date": "2026-07-03T22:00:00.000Z",
    "tiles": 2048,
    "won": true
  },
  {
    "id": "1751500000000-0.555666777",
    "score": 8192,
    "date": "2026-07-03T20:05:00.000Z",
    "tiles": 1024,
    "won": false
  }
]
```

#### Insertion and Trimming Behavior

- New entries are **prepended** (`[newEntry, ...history]`), maintaining newest-first order without a sort pass.
- The list is truncated to `MAX_ENTRIES = 50` after prepending, so the oldest entry is evicted when the cap is exceeded.

#### Generated Fields

The following fields are generated automatically and must not be supplied by the caller:

| Field  | Generation method                                    |
|--------|------------------------------------------------------|
| `id`   | `` `${Date.now()}-${Math.random()}` ``               |
| `date` | `new Date().toISOString()`                           |

#### Error Conditions

| Condition                                     | Return value                       | Side effect            |
|-----------------------------------------------|------------------------------------|------------------------|
| `localStorage` read fails during load         | Current persisted history (or `[]`) | `console.error` logged |
| `localStorage.setItem` fails during save      | `void` (save is silent no-op)       | `console.error` logged |
| Any uncaught exception during add operation   | Result of `loadHistory()`           | `console.error` logged |

---

### DELETE /score-history

Removes the score history storage key from `localStorage`, effectively resetting history to empty.

**Operation**: `clearHistory()`
**Storage key**: `scoreHistory2048`

#### Request

No parameters.

#### Response

`void` — no return value.

#### Error Conditions

| Condition                                      | Return value | Side effect            |
|------------------------------------------------|--------------|------------------------|
| `localStorage.removeItem` throws               | `void`       | `console.error` logged |

---

## Utility Function Signatures

Complete function signatures from `src/utils/leaderboard.ts` and `src/utils/scoreHistory.ts`.

### Leaderboard Utilities

```typescript
// src/utils/leaderboard.ts

/**
 * Reads and parses `leaderboard2048` from localStorage.
 * Returns [] on any error.
 */
export const loadLeaderboard = (): LeaderboardData

/**
 * Serializes `data` and writes it to `leaderboard2048` in localStorage.
 * Silent no-op on storage errors.
 */
export const saveLeaderboard = (data: LeaderboardData): void

/**
 * Creates a new LeaderboardEntry from `score` and `maxTile`, appends it to
 * the current leaderboard, sorts by score descending, trims to 10 entries,
 * saves, and returns the updated list.
 */
export const addLeaderboardEntry = (
  score: number,
  maxTile: number
): LeaderboardData

/**
 * Removes `leaderboard2048` from localStorage.
 * Silent no-op on storage errors.
 */
export const clearLeaderboard = (): void

/**
 * Returns true if `score` would qualify for the top-10 leaderboard.
 * Returns false on any error.
 */
export const isTopScore = (score: number): boolean
```

### Score History Utilities

```typescript
// src/utils/scoreHistory.ts

/**
 * Reads and parses `scoreHistory2048` from localStorage.
 * Returns [] on any error.
 */
export const loadHistory = (): ScoreHistory

/**
 * Serializes `data` and writes it to `scoreHistory2048` in localStorage.
 * Silent no-op on storage errors.
 */
export const saveHistory = (data: ScoreHistory): void

/**
 * Creates a new ScoreHistoryEntry from `score`, `maxTile`, and `won`,
 * prepends it to the current history, trims to 50 entries, saves,
 * and returns the updated list.
 */
export const addHistoryEntry = (
  score: number,
  maxTile: number,
  won: boolean
): ScoreHistory

/**
 * Removes `scoreHistory2048` from localStorage.
 * Silent no-op on storage errors.
 */
export const clearHistory = (): void
```

---

## Error Handling

All utility functions follow a uniform error contract:

- All operations are wrapped in `try/catch`.
- On any caught exception, `console.error` is called with the error.
- Read operations return an empty array `[]` on failure.
- Write operations (`save*`, `clear*`) are silent no-ops on failure.
- Compound operations (`add*`) fall back to a fresh `load*` call and return its result on failure.

**No exceptions propagate to the caller.** Callers must not rely on thrown errors to detect failures; instead, they should compare returned arrays against expected state if strict error detection is required.

### Error Response Shape

There is no structured error object. All error information is written to `console.error` with the message string and the caught `Error` or `DOMException` as a second argument.

```typescript
// Pattern used in all error handlers:
console.error('Failed to [operation]:', error);
```

---

## Capacity and Limits

| Resource      | `localStorage` Key  | Maximum Entries | Eviction Policy                                      |
|---------------|---------------------|-----------------|------------------------------------------------------|
| Leaderboard   | `leaderboard2048`   | 10              | Lowest-score entry removed when cap exceeded         |
| Score History | `scoreHistory2048`  | 50              | Oldest entry (last in array) removed when cap exceeded |

### Entry ID Format

```
${Date.now()}-${Math.random()}
```

| Segment        | Type     | Description                                              |
|----------------|----------|----------------------------------------------------------|
| `Date.now()`   | `number` | Unix timestamp in milliseconds at time of entry creation |
| `Math.random()`| `number` | Random float in [0, 1) for collision avoidance           |

IDs are not guaranteed to be globally unique but have negligible collision probability within a single browser session.

---

## Authentication

No authentication is required or implemented. All operations execute in the browser context using the current origin's `localStorage`. Data is scoped to the origin (`window.location.origin`) by the browser's same-origin policy.

There are no API keys, tokens, session identifiers, or user accounts.

---

## Rate Limiting

No rate limiting is implemented. All operations are synchronous `localStorage` read/write calls. Practical throughput is constrained only by browser `localStorage` I/O performance, which is synchronous and blocks the main thread.

**Browser storage quota**: `localStorage` is subject to per-origin browser storage quotas (typically 5–10 MB). If the quota is exceeded, `localStorage.setItem` will throw a `DOMException` with `name === 'QuotaExceededError'`. This is caught by the `try/catch` wrappers in all write operations and logged to `console.error`.

---

## Cross-References

- Learn by building: [API Endpoints Tutorial](../tutorials/api-endpoints.md)
- Solve specific problems: [API Endpoints How-to](../how-to/api-endpoints.md)
- Understand the design: [API Endpoints Explanation](../explanation/api-endpoints.md)
