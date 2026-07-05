# Understanding REST API Endpoint Design

> **Purpose**: This document explains the conceptual foundations behind REST API design decisions — why REST is structured the way it is, how HTTP semantics map onto game data, and what principles should guide every choice from URL shape to error payloads.
> **Audience**: Developers who already understand HTTP and React but want to reason confidently about API design rather than just following conventions.
> **Prerequisite Knowledge**: Basic familiarity with HTTP, React component lifecycle, and TypeScript.

---

## The Big Picture

An API is a contract between two systems about how they will communicate. In a game like 2048, that contract governs how the browser negotiates with a server around the things players care about: submitting scores, fetching leaderboards, persisting game state, and identifying players. Every design decision in an API — from whether a URL segment is a noun or a verb to whether pagination uses offsets or cursors — encodes a theory about how those systems will evolve, how clients will behave under unreliable networks, and who bears the cognitive burden of managing state.

REST is not a protocol. It is a set of architectural constraints that, when followed, produce systems with predictable failure modes, natural cacheability, and a uniform mental model regardless of the domain. Understanding why those constraints exist is more useful than memorizing their rules.

### Why This Matters

In a 2048 leaderboard context, poor API design decisions compound quickly. An API that conflates game sessions with player identities will make anonymous play awkward. An API that uses POST for score retrieval will defeat CDN caching. An API that returns flat 200 OK responses for every operation — including failures — will force every client to implement its own error-detection logic. Each of these is a recoverable mistake, but all of them impose ongoing costs on every consumer of the API.

---

## Historical Context

### The Problem Space

Before REST was articulated by Roy Fielding in his 2000 dissertation, distributed web systems fell into two camps. CORBA and SOAP treated the network as a transport layer for remote procedure calls — the web was just a pipe through which method invocations traveled. This model produced APIs that were powerful but brittle: tightly coupled to implementation details, opaque to intermediate systems like proxies and caches, and difficult to evolve without breaking clients.

The web itself, however, was already functioning as a massively distributed hypermedia system. Browsers fetched documents, cached responses based on headers, and followed links without any prior knowledge of server topology. Fielding's insight was to formalize what the web already did naturally and apply those same constraints to application-level APIs.

### Evolution of Solutions

REST emerged as a descriptive name for the architectural style of the web, then gradually became prescriptive as developers used it to design APIs. "REST" became associated with HTTP verbs + resource URLs + JSON, though many APIs that call themselves RESTful violate its core constraints — particularly statelessness and uniform interface.

GraphQL, developed internally at Facebook around 2012 and open-sourced in 2015, addressed a genuine pain point in REST: the over-fetching and under-fetching problem that arises when clients have diverse data needs. A leaderboard widget might need player name and score; a detailed profile view might need the same player's full game history and achievements. REST forces a choice between one bloated endpoint or many fine-grained ones. GraphQL lets the client specify exactly what it needs.

JSON:API emerged as an attempt to standardize the JSON envelope format that REST APIs use, addressing the lack of consensus around how to represent relationships, errors, and pagination metadata.

### Current State

In 2026, most greenfield APIs choose between plain REST with JSON, REST with JSON:API conventions, or GraphQL. gRPC occupies a different niche (internal service-to-service communication where network efficiency matters more than human readability). tRPC has grown in TypeScript-heavy stacks because it eliminates the schema duplication problem by sharing types between server and client. Each represents a different theory about where complexity should live.

---

## Core Concepts

### Statelessness

**What it is**: Every request from client to server must contain all the information necessary to understand and process the request. The server retains no session state between requests.

**Why it exists**: Stateful servers create invisible coupling between requests. If the server must remember that "this client is currently in the middle of a game session started 3 minutes ago" in order to correctly interpret the next request, then that client is pinned to that server instance. Horizontal scaling becomes a coordination problem. A stateless API can route any request to any server instance.

**How it relates to game state**: In a 2048 context, this means the server should not maintain a "current game" per user. If a player submits a score, the request should contain the complete score data — not a reference to a server-side session. If the server validates moves server-side (to prevent cheating), each validation request should include the full board state, not a delta applied to a server-held board.

**Mental Model**: Think of statelessness as the postal system versus a phone call. A letter (stateless request) carries everything needed to act on it: the recipient, the return address, the full message. A phone call (stateful connection) relies on both parties maintaining shared context of the ongoing conversation.

### Uniform Interface

**What it is**: Resources are identified in requests (through URIs), resources are manipulated through representations, messages are self-descriptive, and hypermedia drives application state.

**Why it exists**: Uniformity is what allows generic infrastructure — proxies, caches, load balancers, API gateways — to understand and interact with HTTP traffic without knowing anything about the application domain. An HTTP cache does not need to know what a "leaderboard" is to understand that a `GET /leaderboards/global` response with `Cache-Control: max-age=60` can be served from cache for 60 seconds.

**The resource abstraction**: Resources are conceptual things, not database tables and not functions. `/scores` is not "the scores table." It is the concept of a collection of score records that the API exposes. This distinction matters when resources cut across multiple tables, or when you want to expose a computed resource like `/leaderboards/weekly-top-10` that has no direct database equivalent.

### Resource-Based URLs

**What it is**: URLs identify resources (nouns), not operations (verbs). HTTP methods express the operation.

**Why it exists**: The web's URL space is a shared global naming system. URLs are cached, bookmarked, shared, and indexed. A URL that encodes an operation (`/getTopScores`, `/submitScore`) is harder to reason about because the HTTP method and the URL are both encoding intent, creating ambiguity. Does `POST /getTopScores` retrieve scores? Does `GET /submitScore?score=1024` submit a score?

**Mental Model**: Think of URLs as addresses and HTTP methods as the action taken at that address. You do not change the address of a building to describe what you want to do there. You knock (GET), you deliver (POST), you replace the contents (PUT), you leave a note updating one thing (PATCH), or you remove something (DELETE).

---

## How HTTP Methods Map to CRUD Operations

The mapping between HTTP methods and CRUD operations is not arbitrary — each HTTP method carries semantic guarantees that the rest of the infrastructure relies on.

### GET: Retrieval Without Side Effects

GET is defined as safe (no observable side effects) and idempotent (identical requests produce identical results). These properties are what allow browsers to prefetch, proxies to cache, and retry logic to re-issue GET requests automatically on network failure.

For a 2048 API:
- `GET /scores/{id}` — retrieve a specific score record
- `GET /leaderboards/global` — retrieve the global leaderboard
- `GET /games/{id}` — retrieve a saved game state

The safety constraint matters: if your client caches `GET /leaderboards/global` and serves it from memory for 30 seconds, no score submission will be missed because GET never submits anything.

### POST: Creating New Resources

POST is neither safe nor idempotent. Each POST creates something new or triggers a side effect. The server determines the identity of the created resource and returns it in the `Location` header.

- `POST /scores` — submit a new score record, returns `201 Created` with the new score's URL

The non-idempotency of POST is a real constraint: if a network failure prevents the client from receiving the 201 response, it cannot safely retry the POST without risking a duplicate submission. This is a genuine design problem for score submission — a player who submits 2048 and gets a timeout might submit again, creating two identical scores. Solutions include idempotency keys (client generates a unique ID per submission attempt) or client-side deduplication logic.

### PUT: Full Replacement

PUT is idempotent: sending the same PUT request multiple times has the same effect as sending it once. PUT replaces the entire resource.

- `PUT /games/{id}` — overwrite a saved game state entirely

The idempotency makes PUT safe to retry on network failure, which is why it is the right choice for "save game" semantics where the client has the authoritative full state.

### PATCH: Partial Update

PATCH applies a partial modification. It is not idempotent unless the patch format itself is idempotent (a JSON Merge Patch that sets a field to a specific value is idempotent; a JSON Patch that increments a counter is not).

- `PATCH /players/{id}` — update a player's display name without overwriting their full profile

### DELETE: Removal

DELETE is idempotent: deleting a resource that no longer exists should return 404, but the second DELETE call has the same net effect (the resource is absent) as the first. Retrying a DELETE is safe.

### Why This Mapping Exists

The deeper reason for this mapping is not aesthetics — it is the caching infrastructure. HTTP caches know that a successful POST, PUT, PATCH, or DELETE to a URL invalidates any cached representation of that URL. Caches know that GET responses can be stored. These guarantees only work if developers honor the semantic contracts of each method. An API that uses GET to submit scores or POST to retrieve leaderboards is breaking a contract that the infrastructure relies on.

---

## API Versioning Strategies and Trade-offs

Versioning acknowledges a fundamental truth: APIs evolve, and clients cannot all update simultaneously. Every versioning strategy is a theory about how to manage that evolution.

### URL Path Versioning

The version is part of the URL path: `/v1/scores`, `/v2/scores`.

**Why teams choose this**: It is maximally explicit. Every request, every log line, every cached response is labeled with its version. You can run v1 and v2 side by side indefinitely. It is easy to deprecate by monitoring traffic to the v1 prefix.

**The trade-off**: URLs are supposed to identify resources, not API versions. The resource "global leaderboard" has not changed between v1 and v2 — only the representation has. URL versioning conflates resource identity with representation format. It also means clients must update all their URLs when migrating, which is a significant friction point.

**When it fits**: Stable public APIs where different versions may coexist for years, where clients are external and you cannot coordinate migration timing.

### Header Versioning

The version is expressed in a request header: `Accept: application/vnd.2048game.v2+json` or `API-Version: 2`.

**Why teams choose this**: The URL remains stable — the same URL returns different representations depending on the requested version. This is semantically correct: the resource is the same, the representation format differs. It is closer to how HTTP content negotiation was designed to work.

**The trade-off**: It is invisible. Log lines do not show the version. Caching becomes complicated because caches must vary on the header value. Debugging is harder because you cannot reproduce a request by pasting a URL.

**When it fits**: Internal APIs where you control all consumers and can coordinate more tightly, or APIs with a strong philosophical commitment to REST purity.

### Additive Evolution Without Versioning

The argument that deserves serious consideration: most breaking changes can be avoided by designing for forward compatibility from the start. If new fields are always optional and additive, if removed fields are first deprecated (still returned, just documented as deprecated), if endpoints are never deleted but only supplemented — then versioning may never be needed.

**The trade-off**: This requires discipline across every API change and a client ecosystem that ignores unknown fields. It fails when structural changes are unavoidable — when the shape of a resource genuinely needs to change, not just be extended.

**For a 2048 game**: Given that the likely consumer is a single React application you control, additive evolution is often sufficient. The complexity of maintaining versioned endpoints may not be justified until you have external API consumers.

---

## JSON:API vs Plain JSON vs GraphQL

These are not competing technologies in the sense that one is correct. They are different theories about where the problem of API design lives.

### Plain JSON

Plain JSON REST APIs define their own conventions for every concern: how errors are shaped, how pagination metadata is conveyed, how relationships are represented, how partial responses are requested.

**The upside**: Complete freedom. You can optimize the response shape for exactly the client's needs without adhering to a specification. For a game with known, specific endpoints, this freedom is often the right choice.

**The downside**: Every API is slightly different. Every client library is bespoke. The `meta` field in one API is `pagination` in another. The `error` field in one API is `errors` (array) in another. Clients that consume multiple APIs must learn multiple conventions.

**When it fits**: Single-consumer APIs where the server and client teams are the same, or where the response shapes are simple enough that a specification adds overhead without benefit.

### JSON:API

JSON:API (jsonapi.org) is a specification for how to structure JSON responses: how to represent resources, relationships, links, and errors. A conforming client library can work with any conforming server without custom integration code.

**The upside**: Normalization. Relationships are represented as links to resource identifiers, not embedded objects, which makes client-side normalization of data (as React Query or Redux Toolkit Query would do) straightforward. Error objects follow a defined schema with `title`, `detail`, `source`, and `status` fields.

**The downside**: Verbose. A simple score record with three fields becomes a document with a `data` wrapper, a `type` field, an `id` field, and an `attributes` object. For a game leaderboard with dozens of entries, this verbosity multiplies.

**When it fits**: APIs consumed by multiple independent client teams, or where the data model is highly relational and client-side normalization is important.

### GraphQL

GraphQL inverts the REST model: instead of the server defining fixed endpoint responses, the client defines exactly what data it needs in a query language, and the server resolves exactly that data.

**The upside**: Eliminates over-fetching and under-fetching entirely. A leaderboard widget that needs only `{ playerName, score, rank }` gets exactly that. A profile page that needs the same player's `{ fullHistory, achievements, totalGamesPlayed }` sends a different query to the same endpoint and gets exactly that. Both queries go to a single endpoint: `POST /graphql`.

**The downside**: Caching becomes your problem. HTTP cache infrastructure works on URLs. GraphQL uses a single URL, so CDN-level caching is essentially impossible without adding complexity (persisted queries, GET-based queries with query parameter serialization). Client-side caching with Apollo or urql is sophisticated but requires learning new mental models. The query language itself is an additional cognitive layer.

**The trade-off for a 2048 game**: The over-fetching problem is not severe here. Score records are small. The leaderboard has a known, fixed shape. GraphQL introduces significant infrastructure for a problem that does not need it. The calculus changes if you later build a rich player profile system with diverse data needs.

---

## How React Should Consume APIs

The question of how React fetches data is not primarily about which library to use — it is about where to locate the complexity of asynchronous state.

### The Problem with useEffect for Data Fetching

`useEffect` was designed to synchronize React components with external systems. Data fetching is a natural fit conceptually, but `useEffect` exposes every complexity of asynchronous state: loading states, error states, race conditions (when a user navigates before a request completes), stale closures (when effect cleanup is improperly handled), and cache invalidation (when do you refetch?).

A naive `useEffect` implementation for leaderboard data:

```typescript
// This pattern has hidden problems
useEffect(() => {
  fetch('/api/v1/leaderboards/global')
    .then(res => res.json())
    .then(data => setLeaderboard(data));
}, []);
```

This code has no loading state, no error handling, no cancellation (if the component unmounts before the fetch completes, the state update will error), and no way to refetch when a new score is submitted.

### Custom Hooks as an Abstraction Layer

The first improvement is to isolate the complexity in a custom hook. This does not solve the underlying problems, but it localizes them and makes the component code readable:

```typescript
const useLeaderboard = () => {
  const [data, setData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const controller = new AbortController();
    // fetch with abort signal, handle all states
    return () => controller.abort();
  }, []);
  
  return { data, loading, error };
};
```

This pattern moves in the right direction: it makes the hook reusable, it handles cancellation, and it gives the component a clean interface. But it still does not handle caching, deduplication (multiple components requesting the same leaderboard simultaneously), or background refresh.

### React Query and SWR: The Architectural Insight

React Query (TanStack Query) and SWR address a different understanding of the problem. Rather than treating server data as local state that happens to be fetched, they treat it as a cache of server state — a fundamentally different model.

The key insight: server state and client state have different properties. Client state (whether the game overlay is visible, which tile is focused) lives entirely in the browser. Server state (the global leaderboard, a player's score history) is authoritative on the server; the browser holds a stale snapshot that needs periodic synchronization.

React Query owns the cache. Every component that asks for `['leaderboard', 'global']` receives the same cached data and the same loading/error states. A POST to submit a score can invalidate that cache key, causing the leaderboard to automatically refetch. Background refetching on window focus keeps the leaderboard current without explicit polling logic.

**Mental Model**: Think of React Query as a shared data layer that sits between your components and your API. Components subscribe to queries by key; mutations trigger cache invalidation. The component never manages async state directly.

### Choosing Between Approaches

For a 2048 game with a small number of endpoints and a single consumer, custom hooks are often sufficient and carry less conceptual overhead than React Query. The moment you have multiple components that consume the same server data, or when stale-while-revalidate behavior becomes important (showing the last-known leaderboard while fetching the updated one), the React Query model pays off.

---

## Caching Strategies

Caching in APIs operates at multiple layers, and the layers interact in ways that matter for correctness.

### HTTP Cache Headers: Why They Exist

HTTP was designed with caching as a first-class concern because the network is expensive and servers have finite capacity. Cache headers are the server's way of publishing a policy about how its responses can be reused.

**Cache-Control** is the primary mechanism. `max-age=60` tells every cache — browser, CDN, proxy — that this response can be reused for 60 seconds without contacting the server. `no-cache` means the cache must revalidate with the server before serving the response (but can still store it). `no-store` means the response must not be stored at all.

**ETag** and **Last-Modified** enable conditional requests. A client can store a response with its ETag, then later send `If-None-Match: "abc123"` — if the resource has not changed, the server returns `304 Not Modified` with no body, saving bandwidth.

**For a 2048 leaderboard**: The global leaderboard updates infrequently relative to how often it is viewed. `Cache-Control: public, max-age=30, stale-while-revalidate=60` tells CDNs to serve cached responses for up to 30 seconds, and to serve stale responses for up to another 60 seconds while asynchronously fetching a fresh copy. Individual score records, once submitted, never change — `Cache-Control: public, max-age=31536000, immutable` is appropriate.

**The correctness risk**: Over-aggressive caching causes stale data. Under-aggressive caching defeats the purpose and adds latency. The right cache policy is specific to the semantics of each endpoint.

### Client-Side Caching: The Stale-While-Revalidate Pattern

The `stale-while-revalidate` pattern — serve what you have immediately, fetch fresh data in the background — is the dominant pattern in modern React data fetching. React Query implements it as the default behavior.

The insight behind the pattern: in many UI contexts, showing slightly stale data immediately is a better user experience than showing a loading spinner while fetching current data. A leaderboard that shows yesterday's top scores for a fraction of a second before updating to today's is barely perceptible to users. A leaderboard that shows a spinner for 300ms before showing today's scores is noticeably slower.

The exception: scores that a player just submitted. After submitting a score, the player expects to see it appear. This is where cache invalidation matters — the score submission mutation should explicitly invalidate the leaderboard cache, forcing a fresh fetch even if the cached version is young.

### Cache Invalidation: The Hardest Problem

Phil Karlton's observation that "there are only two hard things in Computer Science: cache invalidation and naming things" applies directly to API design. The difficulty is that a cached response does not know about the mutations that should invalidate it.

For a game API, the relationships to reason about:
- Submitting a score should invalidate `/leaderboards/global` and `/leaderboards/weekly`
- Updating a player's display name should invalidate any leaderboard entry that includes that name
- Deleting a score should invalidate the leaderboard and the player's score history

There is no universal solution. The approaches are: time-based expiry (accept some staleness), explicit invalidation (track which mutations affect which resources), event-based invalidation (the server pushes cache-busting events via WebSocket or SSE), or surrogate keys (CDN-level tagging of responses with the resources they depend on).

---

## Error Handling Philosophy

The design of error responses is often the most neglected part of API design and one of the most consequential for client developers.

### What Makes a Good Error Response

A good error response answers four questions simultaneously:
1. What HTTP status code category does this fall into? (4xx = client error, 5xx = server error)
2. What specifically went wrong, in machine-readable form?
3. What specifically went wrong, in human-readable form for debugging?
4. What can the client do about it?

Most APIs answer question 3 but not question 2, making it impossible for clients to handle errors programmatically without brittle string matching.

### The HTTP Status Code Layer

HTTP status codes carry semantic meaning that client code and infrastructure rely on. Using them correctly matters:

- **400 Bad Request**: The request was malformed. The client sent something the server cannot process — wrong field types, missing required fields, invalid value ranges.
- **401 Unauthorized**: The client is not authenticated. The client should prompt for login.
- **403 Forbidden**: The client is authenticated but not authorized. The client should not prompt for login — the user is who they say they are, they just do not have permission.
- **404 Not Found**: The resource does not exist. Different from 403 — 403 reveals that the resource exists.
- **409 Conflict**: The request conflicts with current resource state. Submitting a duplicate score, attempting to start a game that is already in progress.
- **422 Unprocessable Entity**: The request was well-formed but semantically invalid — the server understood what was asked but cannot fulfill it.
- **429 Too Many Requests**: Rate limiting. The client should back off.
- **500 Internal Server Error**: The server failed in an unexpected way. The client cannot fix this.

The distinction between 401 and 403 is not pedantry — a client that receives 403 and re-prompts for login will confuse the user who is already logged in. A client that receives 429 and retries immediately will be permanently banned by most rate limiters.

### Machine-Readable Error Codes

HTTP status codes are not granular enough for programmatic error handling. A `400 Bad Request` can mean fifty different things. The solution is an `error_code` field in the response body that the client can switch on:

```json
{
  "error": {
    "code": "SCORE_ALREADY_SUBMITTED",
    "message": "A score with this idempotency key has already been recorded.",
    "detail": "The score submitted at 2026-07-03T14:22:00Z with key abc-123 matches an existing record.",
    "docs_url": "https://api.2048game.example/docs/errors/SCORE_ALREADY_SUBMITTED"
  }
}
```

The `code` field allows the client to handle this specific case — perhaps by showing the existing score rather than an error. The `message` is for developers debugging in logs. The `detail` provides specific context. The `docs_url` links to documentation explaining the error and recovery options.

### Error Boundaries and the Client's Responsibility

From the React application's perspective, errors fall into categories that warrant different UX responses:

**Transient errors** (network timeouts, 503 Service Unavailable): Retry with backoff. Show a "something went wrong, trying again" message.

**Client errors** (400, 422): Do not retry. Show validation feedback to the user. These errors will not resolve themselves.

**Authentication errors** (401): Redirect to login or refresh the token, then retry the original request.

**Authorization errors** (403): Show an access denied message. Do not retry.

**Not found** (404): Show appropriate empty state. For a score lookup, this might mean "no score found" rather than a generic error.

The philosophy here is that errors are part of the API contract, not exceptional cases. An API that returns 200 OK with `{ success: false, error: "not found" }` forces the client to implement custom error detection logic instead of using the HTTP infrastructure it already has.

---

## Pagination: The Design Decisions Behind Offset vs. Cursor

Pagination exists because returning all records is often impractical or impossible. The choice between offset-based and cursor-based pagination encodes assumptions about how the data will be accessed and how it will change.

### Offset Pagination

Offset pagination uses `?page=3&limit=20` or `?offset=40&limit=20` to request a slice of a sorted collection.

**Why it feels natural**: It maps directly to SQL's `LIMIT` and `OFFSET` clauses. It allows jumping to arbitrary pages — "show me page 47." It is easy to implement and easy for clients to reason about.

**The hidden problems**: Offset pagination is unstable under mutation. If a user is viewing page 2 of the leaderboard (records 21-40 by rank), and a new score is submitted that becomes rank 25, all records ranked 25 and below shift down by one. When the user loads page 3, the first record will be the one that was last on page 2 — they will skip one record and see a duplicate when navigating back. On a live leaderboard, this is a constant problem.

**Performance at scale**: `OFFSET 10000 LIMIT 20` forces the database to generate and discard 10,000 rows before returning the 20 you want. For large datasets, high-offset queries are expensive.

**For a 2048 leaderboard**: The top 100 scores is a common use case, and the leaderboard changes infrequently enough that the instability problem is mild. Offset pagination is probably fine here.

### Cursor Pagination

Cursor pagination replaces the numeric offset with an opaque pointer into the dataset. The server returns a cursor value with each response, and the client sends that cursor to fetch the next page.

```json
{
  "data": [...],
  "pagination": {
    "next_cursor": "eyJzY29yZSI6MTAyNCwiaWQiOiJhYmMxMjMifQ==",
    "has_next": true
  }
}
```

**Why it solves the mutation problem**: The cursor encodes a position in the dataset by value, not by offset. A cursor pointing at "the record after score=1024 for player=abc123" remains valid even if new records are inserted before it. The next-page fetch will correctly return the records that come after that position, regardless of what happened to the records before it.

**The trade-off**: You cannot jump to an arbitrary page. You can only move forward (and backward, if the server supports it). The cursor is opaque — clients should not try to interpret or construct it. The implementation is more complex: the server must be able to reconstruct the query position from the cursor, which often means encoding the sort key values rather than just an ID.

**For a 2048 score history**: A player viewing their own game history might have hundreds of entries. Cursor pagination is appropriate here — they will scroll through sequentially, new games will not disrupt already-viewed entries, and jumping to "page 47" is not a meaningful operation.

### Keyset Pagination

Keyset pagination is related to cursor pagination but more explicit. Instead of an opaque cursor, the client sends `?after_score=1024&after_id=abc123` — the literal values of the sort key at the boundary. This is more debuggable but requires the client to understand the sort key structure.

### The Pagination Shape in the Response

Regardless of strategy, the pagination metadata should be part of the response envelope, not the same level as the data:

```json
{
  "data": [/* score records */],
  "meta": {
    "total": 10483,
    "page": 3,
    "per_page": 20
  },
  "links": {
    "self": "/scores?page=3&limit=20",
    "next": "/scores?page=4&limit=20",
    "prev": "/scores?page=2&limit=20",
    "first": "/scores?page=1&limit=20"
  }
}
```

The `links` object allows the client to navigate without constructing URLs itself — a key HATEOAS (Hypermedia as the Engine of Application State) principle that reduces coupling between client and server URL structure.

---

## Architectural Design

### Design Principles for a Game API

**1. Resources Follow the Domain Model, Not the Database Schema**

The 2048 game has natural resources: `GameSession`, `Score`, `Player`, `Leaderboard`. These correspond roughly to domain concepts, not to any particular database table layout. A `Leaderboard` resource may be computed from `Score` records; it is still a first-class resource because it is a meaningful thing clients want to fetch.

**2. Responses Are Sized for Their Use Cases**

A `GET /leaderboards/global` response should return enough data to render the leaderboard without additional requests. This typically means including the player's display name inline rather than returning player IDs that require a second round of requests. This denormalization in the response is intentional: it trades response size for round-trip count, and in most browser contexts, fewer round trips are more valuable than smaller payloads.

**3. Write Operations Return the Updated Resource**

After `POST /scores`, return the created score record, not just a success flag. After `PUT /games/{id}`, return the updated game state. This allows the client to update its local state without an additional GET request and gives the client confirmation that the server interpreted the write as intended.

**4. Design for Idempotency Where Possible**

Score submission is naturally non-idempotent (each submission is a new event), but you can make it idempotent at the application level using client-generated idempotency keys. The game generates a UUID when the player achieves the score; that UUID is submitted with the score. The server stores the UUID and returns the same response for any subsequent submission with the same UUID. This makes retry logic safe.

---

## Common Misconceptions

### Misconception: RESTful APIs Must Use All HTTP Methods

**Reality**: Many valuable REST APIs use only GET and POST. The constraint is that whatever methods you use, you honor their semantic contracts. An API that uses only GET (for reads) and POST (for writes) is entirely valid if POST operations are clearly non-idempotent and GET operations have no side effects.

**Why the confusion**: REST tutorials often emphasize CRUD-to-method mapping as if it is the central constraint. It is a useful convention, not a defining requirement.

### Misconception: JSON Is Part of REST

**Reality**: REST is HTTP-method-and-resource agnostic about representation format. REST APIs can return XML, HTML, protobuf, or plain text. JSON became the dominant format for web APIs for pragmatic reasons: it is natively parseable in JavaScript, more compact than XML, and human-readable enough for debugging.

**Why the confusion**: Every REST API example uses JSON, so the association has become nearly inseparable in practice.

### Misconception: GraphQL Eliminates the Need for a Well-Designed Schema

**Reality**: GraphQL shifts the design problem from endpoint shape to schema design. A poorly designed GraphQL schema — one with unclear types, ambiguous nullability, deeply nested relationships with no pagination — will produce an API that is difficult to use regardless of the query flexibility it offers. The design problem does not disappear; it changes form.

### Misconception: 200 OK Means Success

**Reality**: HTTP status codes describe the protocol result. A 200 OK means the server successfully processed the request and is returning a representation. It does not mean the business operation succeeded. An API that returns `{ "success": false, "error": "invalid score" }` with a 200 status code is using HTTP incorrectly — it hides the error from infrastructure, logging systems, and generic error handling code.

---

## Implications for Practice

### When Designing APIs for the 2048 Game

Understanding these concepts means:

- The shape of your URLs encodes your domain model. `GET /players/{playerId}/scores` and `GET /scores?playerId={playerId}` are both valid, but the first implies that scores are a sub-resource of players (useful if scores only make sense in player context), while the second treats scores as a top-level resource that can be filtered. The choice should reflect how you expect the API to evolve.

- Error handling is not an afterthought. Designing the error vocabulary (the set of machine-readable error codes and their meanings) before implementing the happy path surfaces ambiguities in the business logic early.

- Caching policy is part of the API contract. A leaderboard endpoint without explicit `Cache-Control` headers will be treated differently by different clients and infrastructure. Making the policy explicit protects against unintended behavior.

- Pagination strategy affects client complexity. An API that starts with offset pagination and later migrates to cursor pagination is a breaking change for clients that construct pagination URLs themselves. Starting with an opaque link-based pagination shape (`links.next`) insulates clients from this change.

### Design Patterns That Emerge

Based on these principles, well-designed game APIs typically exhibit:

- **Separate read and write models**: The payload you submit to `POST /scores` (score value, board final state, timestamp) differs from the resource returned by `GET /scores/{id}` (score value, player name, rank at time of submission, links to related resources). This is the Command Query Responsibility Segregation (CQRS) influence on REST design.

- **Event resources for audit trails**: Rather than mutating game state, recording events (`POST /games/{id}/moves`) preserves history and enables replay. For a browser game this may be over-engineering, but for any game with anti-cheat requirements, the event log is the authoritative record.

- **Computed resources**: Resources like `/leaderboards/global` or `/players/{id}/best-score` are computed from underlying data rather than directly stored. Treating them as first-class resources with their own caching policies separates the client's view of the domain from the server's storage model.

---

## Connecting to Broader Concepts

### Relationship to Richardson Maturity Model

Leonard Richardson's maturity model describes a progression of REST adoption: Level 0 (HTTP as a tunnel for RPC), Level 1 (resource URLs without correct method usage), Level 2 (correct HTTP method semantics), Level 3 (hypermedia controls). Most "REST APIs" in production operate at Level 2. Level 3 (HATEOAS) — where responses contain links to available actions — reduces client-server coupling but requires significant investment and is rare in practice.

### The CAP Theorem's Influence on API Design

Distributed systems cannot simultaneously guarantee consistency, availability, and partition tolerance. This theoretical constraint has practical implications for API design: a leaderboard that must always show the globally consistent ranking (consistency) will be slower and less available than one that can return slightly stale rankings from a local replica. The choice to return stale-while-revalidate data is not just a UX decision — it is taking a position in the consistency-availability trade-off.

### Domain-Driven Design and API Boundaries

The bounded context concept from Domain-Driven Design maps naturally onto API design. The "game session" context (board state, moves, in-progress score) and the "leaderboard" context (submitted scores, rankings, player history) have different consistency requirements, different access patterns, and different rates of change. Designing them as separate API surfaces with separate cache policies reflects this reality.

---

## Deep Dive Topics

For those wanting even deeper understanding:

- **HATEOAS and Hypermedia APIs**: The purist REST vision where clients discover available actions from response links rather than out-of-band documentation. Roy Fielding's dissertation is the primary source.
- **Idempotency Keys and Exactly-Once Semantics**: How Stripe and other payment APIs solve the retry problem for non-idempotent operations. The pattern applies directly to score submission.
- **HTTP/2 and Request Multiplexing**: How HTTP/2's ability to multiplex multiple requests over a single connection changes the economics of making many small requests versus fewer large ones, and what that means for API granularity decisions.
- **Event Sourcing**: The architectural pattern where state is derived from an immutable event log rather than stored directly, and how it relates to the game move recording pattern mentioned above.
- **Rate Limiting Algorithms**: Token bucket vs. leaky bucket vs. fixed window — the algorithms behind `429 Too Many Requests` and why the choice affects client retry behavior.

---

## Summary: The Mental Model

After understanding all of this, think of a REST API as a published vocabulary for a conversation about resources. The URL names a thing. The HTTP method expresses what you want to do with it. The status code tells you how the conversation went. The headers negotiate the terms (format, caching, authentication). The body carries the content.

Every design decision is a choice about who bears complexity: the server or the client, the infrastructure or the application, now or at migration time. The principles of REST exist to distribute that complexity in ways that make the whole system more resilient, more cacheable, and more evolvable.

For a 2048 game specifically, the resources are small and the access patterns are predictable. The design principles still apply, but the stakes of each decision are manageable. A leaderboard API built on these foundations will be easy to cache, easy to evolve, and easy for any new client — mobile app, embeddable widget, admin dashboard — to consume without the API changing.

Key insights to remember:

1. HTTP methods are not just labels — they carry semantic contracts that caching infrastructure, retry logic, and monitoring systems depend on. Violating those contracts creates invisible bugs.

2. Error responses are part of the API surface, not exceptions to it. Designing your error vocabulary is as important as designing your resource shapes.

3. The choice between pagination strategies, response formats, and versioning approaches is always a trade-off between different kinds of complexity. There is no universally correct answer — only answers that fit or do not fit your specific access patterns and evolution constraints.

---

## Further Exploration

- **Build it step by step**: See our [API Endpoints Tutorial](../tutorials/api-endpoints.md)
- **Solve specific problems**: See our [API Endpoints How-to](../how-to/api-endpoints.md)
- **Look up specs**: See our [API Endpoints Reference](../reference/api-endpoints.md)
- **Academic source**: Roy Fielding's 2000 dissertation, "Architectural Styles and the Design of Network-based Software Architectures" — Chapter 5 covers REST constraints in their original form
- **RFC 7231**: The HTTP/1.1 semantics specification, which formally defines the meaning of each method and status code
- **JSON:API specification**: jsonapi.org — the full specification for the JSON:API envelope format
- **TanStack Query documentation**: The conceptual guides explain the server state vs. client state distinction in depth
