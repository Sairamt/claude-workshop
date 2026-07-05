# Getting Started with Authentication: Protect Your 2048 Game

**What you'll learn**: By the end of this tutorial, you'll have a working authentication system in the 2048 React game. Players will log in before playing, their username will appear in the header, and they'll be returned to the login screen when they sign out. You'll be ready to extend this with real backend calls.

**Time required**: 45-60 minutes
**Prerequisites**: You can read a React component and understand what `useState` does. No prior authentication experience needed.

---

## What You'll Build

You'll add four things to the existing game:

1. An `AuthContext` that holds the logged-in user and shares it across the whole app
2. A `LoginForm` component that accepts a username and password
3. A `ProtectedRoute` wrapper that sends unauthenticated visitors to the login screen
4. A logout button wired into the existing `Header`

When you're finished, visiting the game will show the login form. After signing in, the full game appears with a "Sign out" button. Refreshing the page keeps the user signed in (via `localStorage`).

### Why This Example Reflects Real-World Usage

Every authenticated app follows this exact pattern: store who's logged in, block pages that need a login, and provide a way to sign out. Learning it here on a small, familiar project means you can apply the same pattern to any React app you work on next.

---

## Before We Start

### Confirm Your Setup

The project already has React 18, TypeScript (strict mode), Vite, and the Airbnb ESLint config. You only need `react-router-dom` for protected routing. Install it now:

```bash
npm install react-router-dom
npm install --save-dev @types/react-router-dom
```

Verify the install worked:

```bash
npm run typecheck
```

**Expected output**: No errors. If you see errors unrelated to the files we're about to create, note them — they existed before this tutorial.

---

## Step 1: Define Your Auth Types

TypeScript's strict mode means every piece of data needs a type before we use it. Let's start by describing what "a logged-in user" looks like.

Create the file `src/types/auth.ts`:

```typescript
// src/types/auth.ts

export type User = {
  username: string;
};

export type AuthContextValue = {
  user: User | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
};
```

**What just happened**: You defined three types.
- `User` holds the data we store about a signed-in player — just a username for now.
- `AuthContextValue` describes everything the auth context will hand out: the current user (or `null` when nobody is signed in), a `login` function that returns `true` on success and `false` on failure, and a `logout` function.

**Checkpoint**: Run `npm run typecheck`. You should see no new errors.

---

## Step 2: Create the Auth Context

React Context is how you share data — like "who is logged in" — with any component in the tree without manually passing props through every layer.

Create the file `src/contexts/AuthContext.tsx`:

```typescript
// src/contexts/AuthContext.tsx

import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { AuthContextValue, User } from '../types/auth';

// The storage key we'll use to persist the session across page refreshes.
const SESSION_KEY = 'auth_user_2048';

// A helper to load a previously saved user from localStorage.
// Returns null if nothing is stored or if the stored value can't be parsed.
const loadPersistedUser = (): User | null => {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? (JSON.parse(stored) as User) : null;
  } catch {
    return null;
  }
};

// Create the context with undefined as the initial value.
// We'll throw a helpful error if someone tries to use the context outside the provider.
export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

type AuthProviderProps = {
  children: ReactNode;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  // Initialize state from localStorage so the user stays signed in after a refresh.
  const [user, setUser] = useState<User | null>(loadPersistedUser);

  const login = useCallback(
    (username: string, password: string): boolean => {
      // For this tutorial we accept any non-empty username and password.
      // In a real app you would call your backend API here.
      if (username.trim() === '' || password.trim() === '') {
        return false;
      }

      const newUser: User = { username: username.trim() };
      setUser(newUser);

      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
      } catch (error) {
        console.error('Failed to persist session:', error);
      }

      return true;
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// A custom hook that gives any component easy access to the auth context.
// Throws a clear error message if used outside <AuthProvider>.
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
```

**What just happened**: You built the heart of the system.
- `AuthProvider` is a wrapper component. Anything rendered inside it can read the current user and call `login` or `logout`.
- `useAuth` is the hook your other components will call. It hands back `{ user, login, logout }`.
- `loadPersistedUser` and the `localStorage` calls in `login`/`logout` mean the session survives page refreshes — the same approach used by `loadBestScore` in `useGame.ts`.

**Checkpoint**: Run `npm run typecheck`. No new errors expected.

---

## Step 3: Build the Login Form

Now let's create the screen players see before they can play.

Create the file `src/components/LoginForm.tsx`:

```typescript
// src/components/LoginForm.tsx

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';

export const LoginForm = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const success = login(username, password);

    if (!success) {
      setError('Username and password cannot be empty.');
    }
    // If login succeeded, the parent ProtectedRoute will automatically
    // render the game instead of this form — no navigation needed.
  };

  return (
    <div className="login-container">
      <h1 className="login-title">2048</h1>
      <p className="login-subtitle">Sign in to start playing</p>
      <form className="login-form" onSubmit={handleSubmit} noValidate>
        <div className="login-field">
          <label htmlFor="username" className="login-label">
            Username
          </label>
          <input
            id="username"
            type="text"
            className="login-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </div>
        <div className="login-field">
          <label htmlFor="password" className="login-label">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="login-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        {error && <p className="login-error">{error}</p>}
        <button type="submit" className="login-button">
          Sign in
        </button>
      </form>
    </div>
  );
};
```

Now add the styles. Create `src/components/LoginForm.css`:

```css
/* src/components/LoginForm.css */

.login-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background-color: #faf8ef;
  padding: 1rem;
}

.login-title {
  font-size: 5rem;
  font-weight: bold;
  color: #776e65;
  margin: 0 0 0.25rem;
}

.login-subtitle {
  color: #776e65;
  margin: 0 0 2rem;
  font-size: 1rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 320px;
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.login-field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.login-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #776e65;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.login-input {
  padding: 0.625rem 0.75rem;
  border: 2px solid #d9d4ca;
  border-radius: 4px;
  font-size: 1rem;
  color: #776e65;
  background: #faf8ef;
  transition: border-color 0.15s;
}

.login-input:focus {
  outline: none;
  border-color: #f59563;
}

.login-error {
  margin: 0;
  font-size: 0.875rem;
  color: #f65e3b;
}

.login-button {
  margin-top: 0.5rem;
  padding: 0.75rem;
  background-color: #f59563;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s;
}

.login-button:hover {
  background-color: #f5823b;
}
```

**What just happened**: `LoginForm` is a controlled form — React state (`username`, `password`) drives every input's displayed value. When the form submits, it calls `login` from the context. Because `login` updates state inside `AuthProvider`, any component that reads `user` from the context will automatically re-render with the new value.

**Checkpoint**: Run `npm run typecheck`. No new errors expected.

---

## Step 4: Add a Protected Route

A protected route is a component that checks whether the user is signed in. If they are, it renders the real content. If they aren't, it shows the login form.

Create the file `src/components/ProtectedRoute.tsx`:

```typescript
// src/components/ProtectedRoute.tsx

import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LoginForm } from './LoginForm';
import './LoginForm.css';

type ProtectedRouteProps = {
  children: ReactNode;
};

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user } = useAuth();

  if (user === null) {
    return <LoginForm />;
  }

  return <>{children}</>;
};
```

**What just happened**: This tiny component does one job. It reads `user` from the auth context. If `user` is `null`, nobody is signed in, so it renders `<LoginForm />`. If `user` is set, the visitor is authenticated and the real content (`children`) renders. Because it reads from context, it re-renders automatically the moment `login` or `logout` is called.

**Checkpoint**: Run `npm run typecheck`. No new errors expected.

---

## Step 5: Add a Logout Button to the Header

The `Header` component currently shows the score and a "New Game" button. Let's add the signed-in username and a "Sign out" button. We'll extend the existing props type rather than rewriting the component.

Open `src/components/Header.tsx` and replace its entire contents with:

```typescript
// src/components/Header.tsx

import './Header.css';

type HeaderProps = {
  score: number;
  bestScore: number;
  onRestart: () => void;
  username?: string;
  onLogout?: () => void;
};

export const Header = ({
  score,
  bestScore,
  onRestart,
  username,
  onLogout,
}: HeaderProps) => (
  <div className="header">
    <div className="title-container">
      <h1 className="title">2048</h1>
      <div className="scores-container">
        <div className="score-container">
          <div className="score-label">SCORE</div>
          <div className="score">{score}</div>
        </div>
        <div className="score-container">
          <div className="score-label">BEST</div>
          <div className="score">{bestScore}</div>
        </div>
      </div>
    </div>
    <div className="description">
      <p>
        Join the numbers and get to the <strong>2048 tile!</strong>
      </p>
      <div className="header-actions">
        <button type="button" className="restart-button" onClick={onRestart}>
          New Game
        </button>
        {username && onLogout && (
          <div className="user-info">
            <span className="username">{username}</span>
            <button
              type="button"
              className="logout-button"
              onClick={onLogout}
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
);
```

Now open `src/components/Header.css` and add these styles at the bottom of the file:

```css
/* Add to the bottom of src/components/Header.css */

.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.username {
  font-size: 0.875rem;
  color: #776e65;
  font-weight: 600;
}

.logout-button {
  background: none;
  border: 2px solid #bbada0;
  border-radius: 4px;
  color: #776e65;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.625rem;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: border-color 0.15s, color 0.15s;
}

.logout-button:hover {
  border-color: #f59563;
  color: #f59563;
}
```

**What just happened**: Both new props (`username` and `onLogout`) are optional (`?`). This means the existing tests and any callers that don't pass these props will still compile and run without changes. The user info only renders when both are provided.

**Checkpoint**: Run `npm run typecheck`. No new errors expected.

---

## Step 6: Connect Everything in App.tsx

Now wire the context and the protected route into the app. Open `src/App.tsx` and replace its contents with:

```typescript
// src/App.tsx

import { useState } from 'react';
import { Header } from './components/Header';
import { Grid } from './components/Grid';
import { GameOverlay } from './components/GameOverlay';
import { Leaderboard } from './components/Leaderboard';
import { ScoreHistorySidebar } from './components/ScoreHistorySidebar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/AuthContext';
import { useGame } from './hooks/useGame';
import './App.css';

// The game itself, only rendered when a user is signed in.
const GameView = () => {
  const { board, score, bestScore, isGameOver, isWon, resetGame } = useGame();
  const { user, logout } = useAuth();
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  return (
    <div className="app">
      <Header
        score={score}
        bestScore={bestScore}
        onRestart={resetGame}
        username={user?.username}
        onLogout={logout}
      />
      <div className="main-layout">
        <div className="game-container">
          <Grid board={board} />
          <GameOverlay
            isGameOver={isGameOver}
            isWon={isWon}
            onRestart={resetGame}
          />
        </div>
        <ScoreHistorySidebar />
      </div>
      <div className="instructions">
        <p>
          <strong>HOW TO PLAY:</strong> Use your <strong>arrow keys</strong> to
          move the tiles. When two tiles with the same number touch, they{' '}
          <strong>merge into one!</strong>
        </p>
      </div>
      <div className="leaderboard-button-container">
        <button
          type="button"
          className="leaderboard-button"
          onClick={() => setIsLeaderboardOpen(true)}
        >
          View Leaderboard
        </button>
      </div>
      <Leaderboard
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
};

// The root component wraps everything in AuthProvider so every
// component in the tree can access the auth context.
const App = () => (
  <AuthProvider>
    <ProtectedRoute>
      <GameView />
    </ProtectedRoute>
  </AuthProvider>
);

export default App;
```

**What just happened**: You moved the game's JSX into a `GameView` component. `GameView` uses `useAuth` to get the logged-in user's name and the `logout` function, passing them down to `Header`. The root `App` wraps everything: `AuthProvider` makes the context available, and `ProtectedRoute` decides whether to render `GameView` or `LoginForm`.

**Checkpoint**: Run `npm run typecheck`. No new errors expected.

---

## Step 7: Write a Unit Test for useAuth

The project requires tests for new components and utilities. Let's write one for `AuthContext` to confirm the login and logout logic works correctly.

Create the file `src/contexts/AuthContext.test.tsx`:

```typescript
// src/contexts/AuthContext.test.tsx

import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './AuthContext';

// Wrap the hook in AuthProvider for every test in this file.
const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('useAuth', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with no user signed in', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toBeNull();
  });

  it('sets a user after a successful login', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('alice', 'password123');
    });

    expect(result.current.user).toEqual({ username: 'alice' });
  });

  it('returns true when login succeeds', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    let success = false;

    act(() => {
      success = result.current.login('alice', 'password123');
    });

    expect(success).toBe(true);
  });

  it('returns false and sets no user when username is empty', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    let success = true;

    act(() => {
      success = result.current.login('', 'password123');
    });

    expect(success).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('clears the user after logout', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('alice', 'password123');
    });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
  });

  it('persists the session in localStorage on login', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('alice', 'password123');
    });

    const stored = localStorage.getItem('auth_user_2048');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored as string)).toEqual({ username: 'alice' });
  });

  it('removes the session from localStorage on logout', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('alice', 'password123');
    });

    act(() => {
      result.current.logout();
    });

    expect(localStorage.getItem('auth_user_2048')).toBeNull();
  });
});
```

Run just this test file:

```bash
npm run test -- --testPathPattern=AuthContext
```

**Expected output**: All 7 tests pass.

**Checkpoint**: If any test fails, re-read the matching section of `AuthContext.tsx` alongside the test to spot the mismatch. The most common mistake is a typo in the `SESSION_KEY` string.

---

## Step 8: Run the App

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

**Expected behavior**:

1. You see the login form with the 2048 title, a username field, a password field, and a "Sign in" button.
2. Click "Sign in" without filling in either field. You see the error message "Username and password cannot be empty."
3. Type any username (e.g., `alice`) and any password (e.g., `hello`). Click "Sign in".
4. The full game appears. The header shows `alice` and a "Sign out" button next to "New Game".
5. Refresh the page. You're still signed in as `alice` — no login form appears.
6. Click "Sign out". The login form reappears.
7. Sign in again. The game reappears.

**Checkpoint**: If the login form never disappears after signing in, check that `AuthProvider` wraps `ProtectedRoute` in `App.tsx` and that `ProtectedRoute` calls `useAuth` (not the raw `useContext`).

---

## Final Typecheck and Lint

Before wrapping up, run the full suite of checks the project uses:

```bash
npm run typecheck
npm run lint
```

**Expected output**: No errors from `typecheck`. Lint may warn about unused variables or import order — fix any warnings it reports in the files you created.

---

## What You've Accomplished

- Created a `User` type and an `AuthContextValue` type that describe the auth system's shape in TypeScript
- Built an `AuthProvider` that holds sign-in state, persists sessions to `localStorage`, and exposes `login` and `logout` to the whole component tree
- Wrote a `useAuth` hook that any component can call to read the current user or trigger sign-in/sign-out
- Built a `LoginForm` with controlled inputs, inline validation, and automatic redirection on success
- Added a `ProtectedRoute` that renders either the login form or the real content depending on auth state
- Extended the `Header` with optional username and logout props without breaking existing callers
- Wired everything together in `App.tsx` using the provider-and-consumer pattern
- Covered the core auth logic with 7 unit tests

---

## Next Steps

The authentication system you built is real and functional. Here is where to go from here:

- **For background concepts, see** [Authentication Concepts](../explanation/authentication-system.md) — covers how JWTs work, why sessions expire, and the difference between authentication and authorization.
- **For specific tasks, see** [Authentication How-to](../how-to/authentication-system.md) — step-by-step guides for connecting to a real backend, adding token refresh, and protecting individual API calls.
- **For API specs, see** [Authentication Reference](../reference/authentication-system.md) — complete type definitions, hook signatures, and every prop the auth components accept.

---

## Troubleshooting

**Problem**: `useAuth must be used inside an AuthProvider` error in the browser console.
**Solution**: A component is calling `useAuth()` but is rendered outside `<AuthProvider>`. Open `App.tsx` and confirm that `<AuthProvider>` is the outermost wrapper and that every component calling `useAuth` is a descendant of it.

**Problem**: The login form reappears immediately after clicking "Sign in".
**Solution**: `login` is returning `false`. Add a `console.log(username, password)` inside the `handleSubmit` handler in `LoginForm.tsx` to confirm the values being passed. Check for accidental whitespace — `login` trims the username but checks both fields are non-empty after trimming.

**Problem**: `npm run typecheck` reports "Cannot find module '../contexts/AuthContext'".
**Solution**: Confirm the file is saved at exactly `src/contexts/AuthContext.tsx` (not `.ts`). The `.tsx` extension is required because the file contains JSX (`<AuthContext.Provider>`).

**Problem**: After refreshing, the user is not persisted even though `localStorage` appears correct.
**Solution**: The `loadPersistedUser` function runs once on mount. If you see the right data in DevTools > Application > Local Storage but the user is still `null`, check that `loadPersistedUser` is passed as a function reference to `useState` — `useState(loadPersistedUser)` not `useState(loadPersistedUser())`. The former is the lazy initializer pattern; the latter runs on every render.
