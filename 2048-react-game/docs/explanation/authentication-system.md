# Understanding Authentication Systems

> **Purpose**: This document explains the conceptual foundations of authentication — why it works the way it does, what forces shaped its design, and how to think clearly about the trade-offs involved.
> **Audience**: React/TypeScript developers who understand the basics of auth but want the deeper mental models.
> **Prerequisite Knowledge**: HTTP fundamentals, React component lifecycle, basic JavaScript async patterns.

---

## The Big Picture

Authentication is the process of establishing identity. At its core, every authentication system answers one question: "How does the server know who is making this request?"

This sounds simple, but HTTP is stateless by design. Every request arrives as an isolated event — the server has no inherent memory of previous exchanges. This fundamental tension between statelessness and the need to recognize returning users is the source of almost every architectural decision in authentication.

### Why This Matters

How you reason about authentication directly affects:

- What attack vectors your application is exposed to
- How your application scales across servers or cloud functions
- What the user experience feels like (session expiry, remember me, SSO)
- How your React components receive and react to identity changes

Cargo-culting auth patterns without understanding them tends to produce systems that are either too fragile (users getting logged out unexpectedly) or too permissive (security holes that only appear in edge cases).

---

## Historical Context

### The Problem Space

Early web applications solved the statelessness problem with server-side sessions. The server assigned each visitor a random ID, stored all their information in server memory or a database, and set a cookie containing only that ID. Every subsequent request carried the cookie, the server looked up the session, and identity was established.

This worked beautifully for a single server. It became painful as applications grew.

### Evolution of Solutions

**Phase 1 — Server Sessions (1990s–2000s)**
Session data lived on the server. Scaling required sticky sessions (routing a user always to the same server) or shared session stores (Redis, Memcached). The server held the authoritative state.

**Phase 2 — Token-Based Auth (2010s)**
The rise of REST APIs, mobile clients, and single-page applications created pressure to decouple the client from any specific server instance. The insight was to move state from the server to the token itself — cryptographically signed, self-contained, verifiable without a database lookup.

**Phase 3 — Federated Identity and OAuth (2010s–present)**
Users started to resist creating new accounts on every application. Simultaneously, large identity providers (Google, GitHub, Auth0) emerged with the infrastructure to handle authentication at scale. OAuth and OpenID Connect formalized the delegation of identity — "I trust Google to tell you who I am."

### Current State

Modern React applications typically use one of three models: stateful sessions (classic), stateless JWTs, or federated OAuth — often in combination. Each reflects different trade-offs between security, scalability, and developer experience. Understanding which model you are using (and why) is more important than following any single pattern.

---

## Core Concepts

### Tokens vs. Sessions

These two approaches represent fundamentally different philosophies about where trust should live.

```
SESSION-BASED MODEL
─────────────────────────────────────────────────────────
Client                          Server
  │                               │
  │  POST /login {user, pass}     │
  ├──────────────────────────────►│
  │                               │  1. Validates credentials
  │                               │  2. Creates session record in DB
  │                               │  3. Returns Set-Cookie: sessionId=abc123
  │◄──────────────────────────────┤
  │                               │
  │  GET /profile                 │
  │  Cookie: sessionId=abc123     │
  ├──────────────────────────────►│
  │                               │  1. Extracts sessionId from cookie
  │                               │  2. Looks up session in DB ← DB call!
  │                               │  3. Loads user data
  │◄──────────────────────────────┤


TOKEN-BASED MODEL
─────────────────────────────────────────────────────────
Client                          Server
  │                               │
  │  POST /login {user, pass}     │
  ├──────────────────────────────►│
  │                               │  1. Validates credentials
  │                               │  2. Creates signed JWT with user data
  │                               │  3. Returns token in response body
  │◄──────────────────────────────┤
  │  (client stores token)        │
  │                               │
  │  GET /profile                 │
  │  Authorization: Bearer <JWT>  │
  ├──────────────────────────────►│
  │                               │  1. Extracts JWT from header
  │                               │  2. Verifies signature ← no DB call!
  │                               │  3. Reads user data from token payload
  │◄──────────────────────────────┤
```

The session model requires a database round-trip on every authenticated request. The token model moves that cost to the login event, paying it once in exchange for a signed artifact the server can verify independently.

**Mental Model**: A session is like a cloakroom ticket — the coat (your identity) stays at the counter, and the ticket is worthless without the counter. A token is like a notarized document — the document carries the information itself, and any notary who recognizes the seal can verify it.

### JWT Structure

A JSON Web Token is three Base64URL-encoded sections separated by dots.

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9   ← Header
.eyJzdWIiOiJ1c2VyXzEyMyIsInJvbGUiOiJhZG1pbiIsImV4cCI6MTc1MzIwNjQwMH0   ← Payload
.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c   ← Signature
```

**Header**: Metadata about the token — which algorithm signs it (`alg`) and its type (`typ`).

**Payload (Claims)**: The actual data. Standardized claims include:
- `sub` — the subject (user ID)
- `exp` — expiration timestamp (Unix epoch)
- `iat` — issued-at timestamp
- `iss` — issuer (who created the token)
- `aud` — audience (intended recipient)

Custom claims sit alongside these: roles, permissions, tenant IDs, feature flags.

**Signature**: Computed over header + payload using a secret key (HMAC) or private key (RSA/ECDSA). This is what prevents tampering — any modification to header or payload invalidates the signature.

**What JWTs are not**: Encrypted. The payload is Base64URL-encoded, not encrypted. Anyone who possesses the token can read its contents. Sensitive data (passwords, PII beyond a user ID) should never travel inside a JWT payload.

**Mental Model**: A JWT is a tamper-evident envelope. You can read what's on the outside, but you cannot change the contents without breaking the seal, and the seal is checked by the recipient.

### The OAuth Flow

OAuth 2.0 solves a specific problem: how can a user grant an application access to resources on another service, without sharing their credentials with that application?

The core insight is delegation through short-lived authorization codes.

```
AUTHORIZATION CODE FLOW
─────────────────────────────────────────────────────────────────────
User          Your App          Authorization Server     Resource Server
  │               │                     │                      │
  │  Click Login  │                     │                      │
  ├──────────────►│                     │                      │
  │               │  Redirect to /auth  │                      │
  │               │  ?client_id=...     │                      │
  │               │  &redirect_uri=...  │                      │
  │               │  &scope=openid...   │                      │
  │               ├────────────────────►│                      │
  │               │                     │                      │
  │  Login page shown to user           │                      │
  │◄────────────────────────────────────┤                      │
  │  User enters credentials            │                      │
  ├────────────────────────────────────►│                      │
  │                                     │                      │
  │  Redirect back to app               │                      │
  │  ?code=AUTHORIZATION_CODE           │                      │
  │◄────────────────────────────────────┤                      │
  │               │                     │                      │
  │  Redirect with code                 │                      │
  ├──────────────►│                     │                      │
  │               │                     │                      │
  │               │  POST /token        │                      │
  │               │  {code, secret, ..} │                      │
  │               ├────────────────────►│                      │
  │               │                     │                      │
  │               │  {access_token,     │                      │
  │               │   id_token,         │                      │
  │               │   refresh_token}    │                      │
  │               │◄────────────────────┤                      │
  │               │                                            │
  │               │  GET /userinfo                             │
  │               │  Authorization: Bearer access_token        │
  │               ├───────────────────────────────────────────►│
  │               │◄───────────────────────────────────────────┤
```

The authorization code is short-lived (seconds to minutes) and single-use, exchanged server-to-server for tokens. The user's credentials never touch your application. Your client secret never touches the browser.

**OpenID Connect (OIDC)** is a thin identity layer built on OAuth 2.0. Where OAuth issues access tokens for authorization ("can access this resource"), OIDC issues ID tokens for authentication ("this is who the user is"). In practice, most modern auth providers use OIDC for login flows — the `id_token` is typically a JWT containing the user's identity claims.

**Mental Model**: OAuth is a valet key. You give the valet a key that only opens the car door, not the trunk or the glove box. You never give them your house key, and you can take the valet key back at any time.

### React Context for Auth State

React Context solves a specific problem: how do components at any depth in the tree access shared state without prop drilling?

For authentication, the relevant state includes: who is the current user, whether a session is loading, and what tokens are available. This state is genuinely global — a `<Header>` component needs it, a `<PrivateRoute>` needs it, an API utility function needs it.

```
WITHOUT CONTEXT — prop drilling
─────────────────────────────────────────
App (holds user state)
  └── Layout (passes user down)
        └── Header (passes user down)
              └── UserMenu (needs user)
              └── LogoutButton (needs onLogout)


WITH CONTEXT — direct consumption
─────────────────────────────────────────
AuthProvider (holds user state)
  └── Layout (does not care)
        └── Header (does not care)
              └── UserMenu (useAuth() → user)
              └── LogoutButton (useAuth() → logout)
```

The conceptual model is a broadcast channel. `AuthProvider` publishes state to anyone who subscribes via `useAuth()`. Components opt into the channel without the intermediate components needing to participate.

What belongs in auth context:

| State             | Why it belongs here                          |
|-------------------|----------------------------------------------|
| `user`            | Needed by many unrelated components          |
| `isAuthenticated` | Controls routing and conditional rendering   |
| `isLoading`       | Prevents flash of unauthenticated content    |
| `login()`         | Initiates auth flow from anywhere            |
| `logout()`        | Clears state and tokens consistently         |
| `token`           | Needed by API utilities for request headers  |

What does not belong in auth context:

| State                | Why it does not belong                          |
|---------------------|-------------------------------------------------|
| User profile data    | Too much data, belongs in a dedicated store     |
| Permissions checks   | Should be derived from `user`, not stored again |
| Request loading state| Specific to each component/hook                |

---

## Architectural Design

### Design Principles

**1. Separation of Concerns: Authentication vs. Authorization**

These are different problems. Authentication answers "who are you?" Authorization answers "what are you allowed to do?" Conflating them leads to fragile systems where changing a permission requires modifying the auth layer.

In practice: your JWT or session tells you who the user is. A separate permissions check (either in the token claims or fetched from the server) tells you what they can do. Your `PrivateRoute` components should call an authorization function that reads the user object — they should not read raw token claims directly.

**2. Tokens Have a Lifecycle**

Every token should have an expiration. This is not bureaucracy — it limits the damage window if a token is compromised. A stolen token that expires in 15 minutes is vastly less dangerous than one that never expires.

The tension: short expiry improves security but degrades user experience (frequent re-logins). The industry solution is the access/refresh token pair:

```
Access Token:  Short-lived (15 min–1 hour), used for every API call
Refresh Token: Long-lived (days–weeks), used only to get new access tokens
               Stored more securely, rotated on use
```

**3. Never Trust the Client**

From the server's perspective, any data arriving from the browser — including tokens, user IDs, roles — could have been fabricated. The server must verify every request independently. This is why JWT signatures exist: the server checks cryptographic proof rather than taking the client's word.

For React developers, this means: client-side auth checks are a UX convenience, not a security mechanism. A `PrivateRoute` that hides UI elements is stopping honest users from hitting wrong pages. A determined attacker will bypass it. Real authorization happens on the server.

### Key Design Decisions

#### Decision: Where to Store Tokens

This is the most contested question in frontend auth. The two main choices:

**localStorage**

- Pros: Simple API, persists across tabs, easy to access from JavaScript anywhere
- Cons: Accessible to any JavaScript on the page — including injected scripts from XSS attacks. If an attacker can run JavaScript in your app's origin, they can steal every token in localStorage.

**HttpOnly Cookies**

- Pros: Inaccessible to JavaScript entirely. Even a successful XSS attack cannot read an HttpOnly cookie. The browser automatically attaches it to matching requests.
- Cons: Requires CSRF protection. Cannot easily share across different subdomains. Requires backend cooperation to set/clear cookies.

```
ATTACK SURFACE COMPARISON

localStorage          HttpOnly Cookie
─────────────         ───────────────
XSS attack: YES  ←   XSS attack: NO
CSRF attack: NO  →   CSRF attack: YES
Cross-tab: YES        Cross-tab: YES (browser handles it)
Cross-origin: NO      Cross-origin: NO (same-origin policy)
Requires backend: NO  Requires backend: YES (to set cookie)
```

The security community generally prefers HttpOnly cookies for access tokens because XSS is more common than CSRF, and CSRF has reliable mitigations (SameSite attribute, CSRF tokens). However, localStorage is pragmatic for applications with strong XSS defenses and no backend control over cookie-setting.

**Mental Model**: localStorage is a filing cabinet in the lobby — convenient but visible to anyone who walks in. HttpOnly cookies are in a locked safe that only the bank teller (the browser itself) can open.

#### Decision: JWTs vs. Opaque Tokens

This decision sits at the heart of the stateless vs. stateful trade-off.

| Dimension              | JWT                              | Opaque Token                    |
|------------------------|----------------------------------|---------------------------------|
| Verification           | Cryptographic (no DB call)       | Database lookup required        |
| Revocation             | Hard — must wait for expiry      | Immediate — delete from DB      |
| Payload                | Self-contained claims            | Just an identifier              |
| Size                   | Larger (base64 encoded claims)   | Small (random string)           |
| Scaling                | Excellent (stateless)            | Requires shared token store     |
| Inspection             | Readable by anyone with token    | Opaque outside auth server      |

JWTs are essentially a cache of user data baked into a signed artifact. The caching trade-off applies: you gain read performance and statelessness, you lose the ability to invalidate stale data instantly.

The classic JWT revocation problem: a user's role changes, or they are banned. The server cannot "reach into" existing JWTs and change them. You must wait for expiry or maintain a revocation list — which reintroduces database lookups and partially defeats the purpose.

Short expiry (15 minutes) is the standard mitigation. Anything requiring immediate revocation (security incidents, role changes with immediate effect) requires either short expiry or a revocation list.

---

## Trade-offs and Alternatives

### Security vs. Developer Experience

Secure auth patterns often create friction. HttpOnly cookies require backend changes. Short token expiry requires refresh token rotation logic. PKCE in OAuth adds implementation complexity.

The relevant question is never "is this convenient?" but "what is my actual threat model?" An internal enterprise tool with SSO and network-level controls has a different profile than a consumer application handling financial data.

### Flexibility vs. Simplicity

Rolling your own auth gives you full control. It also means full responsibility for every edge case: token rotation, session fixation, timing attacks in comparison functions, secure storage of refresh tokens. The failure modes are subtle and the consequences are severe.

Third-party auth providers (Auth0, Clerk, Supabase Auth, Firebase Auth) trade some flexibility for dramatically reduced attack surface. They maintain the libraries, patch vulnerabilities, and provide tested implementations of complex flows. For most applications, this is the correct trade-off.

### Single-Page App Considerations

React SPAs have specific auth challenges that server-rendered apps do not face:

**The silent refresh problem**: When a user has a tab open for hours, their access token expires. The app must silently refresh it without interrupting the user. This requires a refresh token flow running in the background, usually implemented as a timer or an API interceptor that catches 401 responses.

**The initial load race**: On page refresh, the app must re-establish authentication state before rendering protected content. A brief loading state (`isLoading: true`) prevents the flash of unauthenticated content that occurs when React renders before auth state is known.

**The shared state problem**: Multiple tabs in the same browser should share auth state. A logout in one tab should log out all tabs. The `storage` event on `localStorage` changes (or BroadcastChannel API) can synchronize state across tabs.

---

## Security Considerations

### Why XSS Is the Dominant Threat

Cross-site scripting allows an attacker to execute arbitrary JavaScript in your application's origin. From that position, they can read localStorage, make authenticated API calls, steal form inputs, and exfiltrate data. The browser's same-origin policy provides no protection because the attack code is running inside your origin.

For auth specifically: a successful XSS attack against an application storing tokens in localStorage means complete account takeover for any user who visits the compromised page.

Mitigations:
- Content Security Policy (CSP) headers dramatically limit what injected scripts can do
- Sanitize all user-generated content rendered as HTML
- HttpOnly cookies remove token theft even if XSS occurs
- Short-lived tokens limit the damage window

### Why CSRF Exists (and How Cookies Create It)

Browsers automatically attach cookies to matching requests, regardless of where those requests originate. This is useful for user experience (you stay logged in) and dangerous for security (an attacker's page can trigger requests to your server that carry your session cookie).

CSRF attacks work because the server cannot distinguish a request triggered by the user from one triggered by a malicious third-party page — both arrive with the same cookie.

Mitigations:
- `SameSite=Strict` or `SameSite=Lax` cookie attribute: modern browsers refuse to send cookies on cross-site requests
- CSRF tokens: server issues a random token stored in a non-cookie location; client must echo it back; attacker cannot read it from a different origin
- Checking the `Origin` or `Referer` header (weaker, but useful defense-in-depth)

`SameSite=Lax` is now the browser default and eliminates most CSRF vectors. Understanding why CSRF exists explains why you will encounter CSRF tokens in older codebases and why the `SameSite` attribute was such a significant improvement.

### The Importance of HTTPS

Token-based auth collapses entirely without transport security. A token transmitted over HTTP is visible to any network observer (ISP, public Wi-Fi operators, proxies). TLS encrypts the token in transit and prevents token theft at the network layer.

In React development, this is usually transparent — your API server enforces HTTPS in production. The risk is in misconfiguration: development proxy settings that allow HTTP, hardcoded `http://` API base URLs that survive into production, or mixed content that downgrades requests.

---

## Common Misconceptions

### Misconception: "JWTs are encrypted, so they're secure"

**Reality**: Standard JWTs are signed, not encrypted. Base64URL encoding is trivially reversible — it is encoding, not encryption. Any party who possesses a JWT can decode and read its payload.

**Why the confusion**: The signature provides integrity (the token has not been tampered with) and authenticity (it was issued by a party with the signing key), but not confidentiality.

If you need to encrypt JWT payloads, that is a separate standard (JWE — JSON Web Encryption), which is rarely used in practice because sensitive data typically should not be in a token at all.

### Misconception: "Checking the JWT in the frontend is a security check"

**Reality**: Frontend JWT verification is a user experience feature, not a security boundary.

Client-side route guards, role checks, and expiry validation are convenience features that prevent normal users from seeing error states. They do not prevent determined attackers — the network request still reaches your server, which is where real authorization must happen.

The correct mental model: frontend auth checks are optimistic UX. Backend auth checks are mandatory security.

### Misconception: "localStorage is fine if my app doesn't have XSS"

**Reality**: XSS vulnerabilities are frequently introduced by third-party scripts, npm packages, or future code changes. Defense-in-depth means your security model should not rely on perfect, permanent absence of XSS.

Using HttpOnly cookies does not require believing XSS is currently possible in your app. It means that if XSS becomes possible in the future — through a malicious npm package, a CDN compromise, or a developer mistake — tokens remain out of reach.

### Misconception: "OAuth handles authentication"

**Reality**: OAuth 2.0 is an authorization framework. It defines how to delegate access to resources. It does not define how to establish or verify identity.

OpenID Connect (OIDC) is the authentication layer built on OAuth 2.0. When you "Sign in with Google," you are using OIDC (which uses OAuth flows internally) to get an identity assertion, not raw OAuth to get resource access.

This matters because OAuth access tokens say "this user authorized access to X" while OIDC ID tokens say "this is who the user is." Confusing them leads to using access tokens as identity proof, which they are not designed for.

---

## Implications for Practice

### When Designing Your Auth Layer

Understanding these concepts means:

- Choosing token storage is a deliberate security decision, not a convenience choice — document the reasoning
- Auth state in React Context should include `isLoading` to prevent race conditions on initial render
- Short-lived access tokens with refresh token rotation is not over-engineering; it is the appropriate response to the revocation problem
- CSRF protection is needed whenever you use cookies, and `SameSite=Lax` is the minimal baseline

### Design Patterns That Emerge

Based on these principles, well-designed React auth systems typically include:

- An `AuthProvider` wrapping the application root, managing loading/user/token state
- An API client layer that injects tokens into requests and handles 401 responses with automatic refresh
- Protected route components that distinguish between "loading" and "not authenticated" (to avoid flashes of wrong content)
- A logout function that clears all local state and invalidates server-side state (where possible) atomically

---

## Connecting to Broader Concepts

### Relationship to Identity in Distributed Systems

Authentication in SPAs is a specific instance of a broader problem in distributed systems: how do services verify caller identity without centralized, synchronous lookups? JWTs are one answer to this general problem — they appear in microservice-to-microservice auth, IoT device auth, and CLI tool auth for the same reasons they appear in browser applications.

### Industry Patterns

The auth patterns described here align with the OAuth 2.0 and OIDC specifications (RFC 6749, RFC 6750, OpenID Connect Core 1.0), which are the standard on which virtually all modern identity providers are built. Understanding these concepts allows you to read provider documentation, evaluate security advisories, and migrate between providers without starting from scratch.

### Future Directions

**Passkeys (WebAuthn)**: Emerging as a replacement for password-based auth. Rather than a secret you know, a passkey is a cryptographic key pair stored on your device. The private key never leaves the device; the server only holds the public key. This eliminates phishing and credential stuffing as attack vectors.

**Token binding**: Ties tokens cryptographically to a specific TLS connection, making stolen tokens useless. Still emerging in browser support.

**Step-up authentication**: Rather than binary authenticated/not-authenticated, systems increasingly implement risk-based auth that can require additional verification (MFA) for sensitive operations even within an active session.

---

## Summary: The Mental Model

Think of authentication as a three-layer problem:

```
┌────────────────────────────────────────────────────┐
│  IDENTITY LAYER                                    │
│  Who is this user? (OAuth/OIDC, login flow)        │
├────────────────────────────────────────────────────┤
│  SESSION LAYER                                     │
│  How do we maintain that identity across requests? │
│  (tokens vs. sessions, storage decisions)          │
├────────────────────────────────────────────────────┤
│  PRESENTATION LAYER                                │
│  How does React know and react to auth state?      │
│  (Context, routing, loading states)                │
└────────────────────────────────────────────────────┘
```

Each layer has its own concerns, failure modes, and trade-offs. Mixing them — putting identity checks in the presentation layer, or storing session state in component state — is the source of most auth bugs.

Key insights to carry forward:

1. HTTP statelessness is the root cause of auth complexity. Every auth pattern is a different way to re-establish identity across stateless requests.

2. The token-versus-session trade-off is fundamentally about where state lives. Tokens move state to the client (performance, scalability). Sessions keep state on the server (revocability, control).

3. Frontend auth checks are UX, not security. All meaningful authorization happens on the server. Building your mental model around this distinction prevents an entire class of security mistakes.

---

## Further Exploration

- **To implement**: See our [Authentication Tutorial](../tutorials/authentication-system.md)
- **Ready to solve a specific problem**: See our [Authentication How-to](../how-to/authentication-system.md)
- **Looking up specific API details**: See our [Authentication Reference](../reference/authentication-system.md)
- **Specifications**: OAuth 2.0 (RFC 6749), Bearer Token Usage (RFC 6750), OpenID Connect Core 1.0, JWT (RFC 7519)
- **Deeper security reading**: OWASP Authentication Cheat Sheet, OWASP Session Management Cheat Sheet
