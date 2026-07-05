# How to Work with API Endpoints

> **Goal**: Connect the 2048 game's leaderboard and score history features to a remote API
> **Use case**: Replacing or augmenting localStorage persistence with a server-side API
> **Time required**: 15–60 minutes depending on the task

## Prerequisites

Before starting, you should:

- Understand the existing `LeaderboardEntry`, `LeaderboardData`, `ScoreHistoryEntry`, and `ScoreHistory` types in `src/types/`
- Be familiar with `fetch` and async/await in TypeScript
- Have Jest and `@testing-library/react` configured (see `src/setupTests.ts`)
- Know how to run `npm run typecheck` and `npm run test` to verify your changes

## Problem Context

The game currently stores leaderboard and score history data in `localStorage`. When you add a remote API — for a shared leaderboard, cross-device history, or player accounts — you need patterns for authentication, pagination, optimistic updates, resilient retries, and thorough testing.

The tasks below are independent. Tackle whichever ones apply to your situation.

---

## How to Add Authentication Headers to API Requests

**Goal**: Attach a bearer token to every request so the server can identify the caller.

**Step 1: Define a typed API client factory.**

Create `src/utils/apiClient.ts`:

```typescript
type ApiClientOptions = {
  baseUrl: string;
  getToken: () => string | null;
};

type RequestOptions = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

export const createApiClient = ({ baseUrl, getToken }: ApiClientOptions) => {
  const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
    const token = getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token !== null) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API error ${response.status}: ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  };

  return { request };
};
```

**Step 2: Instantiate the client with your token source.**

In `src/utils/leaderboard.ts` (or a dedicated `src/utils/remoteLeaderboard.ts`):

```typescript
import { createApiClient } from './apiClient';

const apiClient = createApiClient({
  baseUrl: 'https://api.example.com',
  getToken: () => localStorage.getItem('authToken'),
});
```

**Step 3: Replace bare `fetch` calls with `apiClient.request`.**

```typescript
import { LeaderboardData, LeaderboardEntry } from '../types/leaderboard';
import { createApiClient } from './apiClient';

const apiClient = createApiClient({
  baseUrl: 'https://api.example.com',
  getToken: () => localStorage.getItem('authToken'),
});

export const fetchLeaderboard = async (): Promise<LeaderboardData> => {
  try {
    return await apiClient.request<LeaderboardData>('/leaderboard');
  } catch (error) {
    console.error('Failed to fetch leaderboard:', error);
    return [];
  }
};

export const postLeaderboardEntry = async (
  score: number,
  maxTile: number
): Promise<LeaderboardEntry> => {
  try {
    return await apiClient.request<LeaderboardEntry>('/leaderboard', {
      method: 'POST',
      body: JSON.stringify({ score, tiles: maxTile, date: new Date().toISOString() }),
    });
  } catch (error) {
    console.error('Failed to post leaderboard entry:', error);
    throw error;
  }
};
```

**Expected result**: Every outbound request carries the `Authorization` header when a token is present. Requests with no token still go through without the header (the server decides whether to reject them).

**Troubleshooting**

- **Problem**: Token is stale after re-authentication.
  **Cause**: The token was captured at module load time.
  **Solution**: Pass `getToken` as a function (as shown above) so it is called at request time, not once at startup.

- **Problem**: `401 Unauthorized` on all requests.
  **Symptoms**: Every `fetch` call throws `API error 401`.
  **Solution**: Verify `localStorage.getItem('authToken')` returns the correct value in the browser console before blaming the header logic.

---

## How to Handle Pagination in List Endpoints

**Goal**: Fetch multiple pages of leaderboard or score history entries and present them as a single list.

**Step 1: Define pagination types.**

Add to `src/types/leaderboard.ts`:

```typescript
export type PaginatedResponse<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  hasNextPage: boolean;
};
```

**Step 2: Write a single-page fetch utility.**

```typescript
import { LeaderboardData, PaginatedResponse } from '../types/leaderboard';

type FetchLeaderboardPageParams = {
  page: number;
  pageSize?: number;
};

export const fetchLeaderboardPage = async ({
  page,
  pageSize = 10,
}: FetchLeaderboardPageParams): Promise<PaginatedResponse<LeaderboardData[number]>> => {
  try {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });

    const response = await fetch(`/api/leaderboard?${params.toString()}`, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`API error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Failed to fetch leaderboard page:', error);
    throw error;
  }
};
```

**Step 3: Accumulate pages in a React component.**

```typescript
import { useState, useEffect, useCallback } from 'react';
import { LeaderboardData } from '../types/leaderboard';
import { fetchLeaderboardPage } from '../utils/leaderboard';

export const usePaginatedLeaderboard = (pageSize = 10) => {
  const [entries, setEntries] = useState<LeaderboardData>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadPage = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchLeaderboardPage({ page: targetPage, pageSize });

      setEntries((prev) =>
        targetPage === 1 ? result.data : [...prev, ...result.data]
      );
      setHasNextPage(result.hasNextPage);
      setPage(targetPage);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [pageSize]);

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const loadMore = () => loadPage(page + 1);

  return { entries, hasNextPage, isLoading, error, loadMore };
};
```

**Expected result**: Calling `loadMore()` appends the next page of entries. `page === 1` resets the list (useful for pull-to-refresh).

**Troubleshooting**

- **Problem**: Duplicate entries appear after calling `loadMore`.
  **Cause**: The component re-mounts between calls, resetting `page` to 1.
  **Solution**: Lift `page` state or use `useRef` to track the last loaded page across renders.

- **Problem**: `hasNextPage` is always `false`.
  **Cause**: API may be returning `total` instead of `hasNextPage`.
  **Solution**: Derive `hasNextPage` locally: `result.page * result.pageSize < result.total`.

---

## How to Implement Optimistic Updates in React

**Goal**: Update the leaderboard or score history in the UI immediately, then sync to the server in the background.

**Step 1: Generate a temporary local ID before the API call.**

```typescript
const generateTempId = (): string => `temp-${Date.now()}-${Math.random()}`;
```

**Step 2: Apply the update immediately and revert on failure.**

```typescript
import { useState, useCallback } from 'react';
import { LeaderboardData, LeaderboardEntry } from '../types/leaderboard';
import { postLeaderboardEntry } from '../utils/leaderboard';

export const useOptimisticLeaderboard = (initialData: LeaderboardData) => {
  const [entries, setEntries] = useState<LeaderboardData>(initialData);

  const addEntry = useCallback(async (score: number, maxTile: number) => {
    const tempEntry: LeaderboardEntry = {
      id: `temp-${Date.now()}-${Math.random()}`,
      score,
      tiles: maxTile,
      date: new Date().toISOString(),
    };

    // Apply optimistically
    setEntries((prev) =>
      [...prev, tempEntry].sort((a, b) => b.score - a.score).slice(0, 10)
    );

    try {
      const confirmedEntry = await postLeaderboardEntry(score, maxTile);

      // Replace the temp entry with the server-confirmed one
      setEntries((prev) =>
        prev.map((e) => (e.id === tempEntry.id ? confirmedEntry : e))
      );
    } catch (error) {
      console.error('Failed to sync leaderboard entry:', error);

      // Roll back the optimistic entry
      setEntries((prev) => prev.filter((e) => e.id !== tempEntry.id));
    }
  }, []);

  return { entries, addEntry };
};
```

**Step 3: Use the hook in place of the existing leaderboard state.**

```typescript
import { useOptimisticLeaderboard } from '../hooks/useOptimisticLeaderboard';
import { loadLeaderboard } from '../utils/leaderboard';

// Inside a component:
const { entries, addEntry } = useOptimisticLeaderboard(loadLeaderboard());
```

**Expected result**: The new entry appears in the list before the API responds. If the request fails, the UI reverts cleanly with no stale data.

**Troubleshooting**

- **Problem**: The temp entry persists after a failed request.
  **Cause**: The rollback `setEntries` call is missing or the temp ID was mutated.
  **Solution**: Keep `tempEntry` in closure scope and never reassign `tempEntry.id` before the rollback.

- **Problem**: The confirmed entry appears twice.
  **Cause**: Both the optimistic and the server entries are present.
  **Solution**: Confirm the `.map` replacement uses the same `tempEntry.id` that was inserted.

---

## How to Retry Failed API Calls

**Goal**: Automatically re-attempt a failed network request with exponential backoff before surfacing an error to the user.

**Step 1: Write a generic retry wrapper.**

Create `src/utils/retry.ts`:

```typescript
type RetryOptions = {
  maxAttempts?: number;
  baseDelayMs?: number;
  shouldRetry?: (error: unknown) => boolean;
};

export const withRetry = async <T>(
  fn: () => Promise<T>,
  {
    maxAttempts = 3,
    baseDelayMs = 300,
    shouldRetry = () => true,
  }: RetryOptions = {}
): Promise<T> => {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      const isLastAttempt = attempt === maxAttempts;
      if (isLastAttempt || !shouldRetry(error)) {
        break;
      }

      const delay = baseDelayMs * 2 ** (attempt - 1);
      await new Promise<void>((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};
```

**Step 2: Wrap your API calls with `withRetry`.**

```typescript
import { withRetry } from './retry';
import { LeaderboardData } from '../types/leaderboard';

export const fetchLeaderboardWithRetry = async (): Promise<LeaderboardData> => {
  try {
    return await withRetry(
      () => fetch('/api/leaderboard').then((r) => {
        if (!r.ok) throw new Error(`API error ${r.status}`);
        return r.json();
      }),
      {
        maxAttempts: 3,
        baseDelayMs: 300,
        // Do not retry client errors (4xx); only retry network/server errors
        shouldRetry: (error) =>
          !(error instanceof Error && error.message.startsWith('API error 4')),
      }
    );
  } catch (error) {
    console.error('Failed to fetch leaderboard after retries:', error);
    return [];
  }
};
```

**Step 3: Apply the same pattern to score history.**

```typescript
import { withRetry } from './retry';
import { ScoreHistory } from '../types/scoreHistory';

export const fetchScoreHistoryWithRetry = async (): Promise<ScoreHistory> => {
  try {
    return await withRetry(
      () => fetch('/api/score-history').then((r) => {
        if (!r.ok) throw new Error(`API error ${r.status}`);
        return r.json();
      }),
      { maxAttempts: 3, baseDelayMs: 300 }
    );
  } catch (error) {
    console.error('Failed to fetch score history after retries:', error);
    return [];
  }
};
```

**Expected result**: Transient network failures retry up to 3 times with delays of 300 ms, 600 ms, and 1200 ms. Client errors (400–499) are not retried.

**Troubleshooting**

- **Problem**: Tests run slowly because retries wait for real timers.
  **Solution**: Use Jest fake timers (`jest.useFakeTimers()`) and advance time with `jest.runAllTimersAsync()` in your test.

- **Problem**: A flaky server returns 503 intermittently, but retries still fail.
  **Cause**: `shouldRetry` is excluding 5xx errors.
  **Solution**: Adjust the predicate — the default `() => true` retries everything; only narrow it when 4xx retries waste time.

---

## How to Test API Integration with Jest and Testing Library

**Goal**: Write integration tests that exercise the full path from a React component through its API utility functions.

**Step 1: Follow the existing mock pattern from `Leaderboard.test.tsx`.**

The project already mocks entire utility modules with `jest.mock`. Use the same approach for API-backed utilities:

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import { Leaderboard } from './Leaderboard';
import * as leaderboardUtils from '../utils/leaderboard';

jest.mock('../utils/leaderboard');

const mockData = [
  { id: '1', score: 5000, date: '2026-07-02T10:00:00.000Z', tiles: 512 },
  { id: '2', score: 3000, date: '2026-07-01T10:00:00.000Z', tiles: 256 },
];
```

**Step 2: Configure the mock before each test.**

```typescript
describe('Leaderboard with remote API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockReturnValue(mockData);
  });

  it('renders entries from the API', () => {
    render(<Leaderboard isOpen onClose={jest.fn()} />);
    expect(screen.getByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('3,000')).toBeInTheDocument();
  });
```

**Step 3: Test async data loading with `waitFor`.**

For components that call async functions in `useEffect`:

```typescript
  it('displays entries after async load', async () => {
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockResolvedValue(mockData);

    render(<Leaderboard isOpen onClose={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('5,000')).toBeInTheDocument();
    });
  });
```

**Step 4: Assert that API functions are called with correct arguments.**

```typescript
  it('posts entry with score and tile on game over', async () => {
    const mockPost = leaderboardUtils.addLeaderboardEntry as jest.Mock;
    mockPost.mockResolvedValue({ id: 'server-1', score: 4096, tiles: 512, date: '2026-07-03T00:00:00.000Z' });

    // Trigger game-over logic that calls addLeaderboardEntry
    // ... render and interact ...

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith(4096, 512);
    });
  });
});
```

**Expected result**: Tests run without a real server, assertions cover both rendering and the contract between components and utility functions.

**Troubleshooting**

- **Problem**: `mockReturnValue` is called but the component still uses the real implementation.
  **Cause**: `jest.mock('../utils/leaderboard')` is missing or the path is wrong.
  **Solution**: Verify the import path in the test file matches the one used inside the component exactly.

- **Problem**: `waitFor` times out.
  **Cause**: The component never updates because the mock returns synchronously but the component awaits a Promise.
  **Solution**: Switch to `mockResolvedValue` (returns a resolved Promise) instead of `mockReturnValue`.

---

## How to Mock API Responses in Tests

**Goal**: Control what the API returns (success, empty list, error) without a live server.

**Step 1: Use `jest.mock` to replace the whole utility module.**

This is the pattern used throughout the project (`Leaderboard.test.tsx`, `ScoreHistorySidebar.test.tsx`):

```typescript
import * as leaderboardUtils from '../utils/leaderboard';
import * as scoreHistoryUtils from '../utils/scoreHistory';

jest.mock('../utils/leaderboard');
jest.mock('../utils/scoreHistory');
```

**Step 2: Override individual functions per test case.**

```typescript
describe('leaderboard edge cases', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows empty state when API returns no entries', () => {
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockReturnValue([]);

    render(<Leaderboard isOpen onClose={jest.fn()} />);

    expect(screen.getByText('No scores yet. Start playing!')).toBeInTheDocument();
  });

  it('handles API errors gracefully', () => {
    (leaderboardUtils.loadLeaderboard as jest.Mock).mockImplementation(() => {
      throw new Error('Network error');
    });

    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    render(<Leaderboard isOpen onClose={jest.fn()} />);

    expect(consoleError).toHaveBeenCalled();
    expect(screen.getByText('No scores yet. Start playing!')).toBeInTheDocument();

    consoleError.mockRestore();
  });
```

**Step 3: Mock `fetch` directly when testing utility functions.**

When testing `fetchLeaderboard` or `fetchScoreHistoryWithRetry` in isolation (not through a component), mock `globalThis.fetch`:

```typescript
describe('fetchLeaderboardWithRetry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns parsed data on success', async () => {
    const mockData = [{ id: '1', score: 1000, tiles: 256, date: '2026-07-03T00:00:00.000Z' }];

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    } as unknown as Response);

    const result = await fetchLeaderboardWithRetry();
    expect(result).toEqual(mockData);
  });

  it('returns empty array after all retries fail', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network failure'));

    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    const result = await fetchLeaderboardWithRetry();

    expect(result).toEqual([]);
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });

  it('retries on server error and eventually resolves', async () => {
    const mockData = [{ id: '1', score: 1000, tiles: 256, date: '2026-07-03T00:00:00.000Z' }];

    globalThis.fetch = jest.fn()
      .mockRejectedValueOnce(new Error('500'))
      .mockRejectedValueOnce(new Error('500'))
      .mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      } as unknown as Response);

    jest.useFakeTimers();
    const promise = fetchLeaderboardWithRetry();
    await jest.runAllTimersAsync();
    const result = await promise;

    expect(result).toEqual(mockData);
    expect(globalThis.fetch).toHaveBeenCalledTimes(3);

    jest.useRealTimers();
  });
});
```

**Step 4: Restore mocks after tests that replace `globalThis.fetch`.**

```typescript
afterEach(() => {
  jest.restoreAllMocks();
});
```

**Expected result**: Tests are hermetic — no outbound network traffic, deterministic pass/fail regardless of server state.

**Troubleshooting**

- **Problem**: `jest.mock` does not affect imports in the module under test.
  **Cause**: ES module hoisting issues or the wrong module path.
  **Solution**: Confirm `jest.mock(...)` is called at the top level of the test file (not inside `describe`), and that the path matches the actual import string used in the component.

- **Problem**: `globalThis.fetch` mock leaks into other test files.
  **Cause**: `jest.restoreAllMocks()` or `jest.clearAllMocks()` was not called.
  **Solution**: Add `afterEach(() => { jest.restoreAllMocks(); })` to the test file, or call it in a global `afterEach` in `src/setupTests.ts`.

- **Problem**: Type errors on the partial `Response` mock object.
  **Cause**: TypeScript requires the full `Response` interface.
  **Solution**: Use `as unknown as Response` to cast the partial mock, as shown above.

---

## Best Practices

- Always include `try/catch` in every async function — the project enforces this convention (see `src/utils/leaderboard.ts`, `src/utils/scoreHistory.ts`).
- Mirror the error logging style: `console.error('Failed to [action]:', error)` with a descriptive prefix.
- Keep API utility functions in `src/utils/` and types in `src/types/` to match the existing project layout.
- Run `npm run typecheck` after any change to types shared between utilities and components.
- Run targeted tests (`npm run test -- --testPathPattern=leaderboard`) rather than the full suite when iterating on a single utility.
- Always call `jest.clearAllMocks()` in `beforeEach` to prevent mock state from leaking between tests, matching the pattern in `Leaderboard.test.tsx` and `ScoreHistorySidebar.test.tsx`.

---

## Related Tasks

- [Configure SSL for Production Deployment](configure-ssl-production.md)
- [Integrate External Authentication](integrate-external-auth.md)

## Further Reading

- **New to APIs?** Start with [API Endpoints Tutorial](../tutorials/api-endpoints.md)
- **Understand the concepts**: [API Endpoints Explanation](../explanation/api-endpoints.md)
- **Look up specs**: [API Endpoints Reference](../reference/api-endpoints.md)
