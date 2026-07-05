# Understanding Microservices Architecture

> **Purpose**: This document builds a conceptual model of microservices — what they actually are, why they exist, and when they make sense — grounding abstract ideas in the concrete domain of a game application.
> **Audience**: Developers with experience building applications who want to understand distributed system design and the reasoning behind architectural choices.
> **Prerequisite Knowledge**: General familiarity with web APIs, databases, and the idea that software can be split into separate processes.

---

## The Big Picture

Microservices is not a technology. It is an organizational and architectural strategy that trades a particular kind of simplicity (everything in one place) for a different kind of simplicity (each piece small and independently understandable). The trade is not always a good one. Understanding microservices means understanding when the trade is worth making — and for most applications, including this 2048 game in its current form, it often is not.

The architecture is best understood not as a technical pattern but as an answer to a specific human problem: how do large teams build and deploy complex systems without stepping on each other constantly?

### Why This Matters

If you build a system that eventually needs to scale — either in traffic, team size, or feature complexity — you will encounter the forces that microservices attempt to address. Understanding the architecture conceptually prepares you to recognize when those forces are actually present versus when you are solving a problem you do not have.

---

## Historical Context

### The Problem Space

In the early days of web applications, everything lived in a single deployable unit: one process that handled HTTP requests, contained all the business logic, and talked to one database. This is a monolith, and there is nothing inherently wrong with one. The original 2048 game by Gabriele Cirulli was a monolith. So was the early version of every major platform you use today.

Monoliths become painful under specific pressures:

- **Team scaling**: When 50 developers work on one codebase, they block each other. A change to the scoring module requires coordination with the authentication team. A database migration locks out everyone. The deployment pipeline becomes a bottleneck.
- **Scaling imbalance**: If your leaderboard gets 100x more traffic than your game engine, you cannot scale just the leaderboard — you must scale the entire application together, wasting resources.
- **Technology lock-in**: You cannot use a graph database for one part of your system and a relational database for another without coupling the entire application to both.
- **Fault isolation**: A memory leak in the score-calculation code crashes the entire application, taking authentication and gameplay down with it.

### The Intermediate Step: Service-Oriented Architecture

Before microservices became the dominant discourse, enterprises practiced Service-Oriented Architecture (SOA). SOA addressed some of the same problems but with a different philosophy: it organized services around shared infrastructure — particularly a central Enterprise Service Bus (ESB) — and tended to produce large, coarse-grained services with complex, vendor-specific communication protocols (SOAP, WSDL).

The ESB became a single point of coupling. The services were large enough that teams still blocked each other. The deployment story was still largely centralized.

### The Microservices Response

The microservices movement, popularized by practitioners at Amazon, Netflix, and later articulated by Martin Fowler and James Lewis around 2014, responded to SOA's failures with a set of principles:

- Services should be small enough to be owned by a team that can feed itself with two pizzas
- Each service is independently deployable
- Services communicate over simple, lightweight protocols (HTTP, message queues)
- No shared infrastructure that becomes a coupling point
- Each service owns its own data store

The key shift from SOA is decentralization: no shared ESB, no shared database schema, no shared deployment pipeline per se. The complexity that was centralized in SOA is distributed to the teams.

---

## Core Concepts

### What a Service Actually Is

A microservice is a process boundary. It is a unit of deployment that encapsulates a specific business capability and exposes that capability through a well-defined interface. The "micro" prefix is misleading — the meaningful constraint is not size but autonomy. A service is micro when it can be:

- Deployed without coordinating with other services
- Understood by a small team without needing to read other services' code
- Replaced entirely without disturbing the rest of the system

**Mental Model**: Think of services as cells in a biological organism. Each cell has a membrane (the API), specialized function (the business logic), and its own metabolic machinery (the data store). The organism can replace individual cells, grow more of them, or lose some without the others knowing the internal chemistry of their neighbors.

### Bounded Contexts and Domain-Driven Design

The most difficult and important question in microservices design is: where do you draw the service boundaries? Drawing them wrong is the source of most microservices pain — you end up with services that are heavily coupled to each other, defeating the purpose.

Domain-Driven Design (DDD), developed by Eric Evans, provides the answer through the concept of a **bounded context**: a linguistic and conceptual boundary within which a particular model of the domain is consistent and valid.

Consider what "score" means in different parts of a game platform:

- To the **game engine**, a score is an integer accumulated during a play session through tile merges
- To the **leaderboard service**, a score is a ranked entry associated with a player and a timestamp
- To the **analytics service**, a score is a data point in a distribution used to understand game difficulty

These are three different things that happen to share the word "score." If you build a single Score service that tries to satisfy all three models, you build a service that is coupled to three different teams' needs. A change to how analytics wants to record scores can break the leaderboard. The boundaries become a source of friction rather than isolation.

A bounded context says: the game engine owns the concept of "score during play." The leaderboard owns the concept of "recorded high scores." The analytics owns the concept of "score as a metric." Each context has its own model. They communicate at the boundaries, translating between models.

```
+---------------------------+     event      +---------------------------+
|     Game Engine Context   |  ----------->  |   Leaderboard Context     |
|                           |                |                           |
|  score: number            |                |  entry: { player, value,  |
|  (current session value)  |                |    timestamp, rank }      |
|                           |                |                           |
+---------------------------+                +---------------------------+
          |
          | event
          v
+---------------------------+
|   Analytics Context       |
|                           |
|  dataPoint: { value,      |
|    session_id, duration } |
|                           |
+---------------------------+
```

The context boundary is where translation happens. Each service speaks its own dialect of the domain language. The event fired at the boundary is the translation layer.

**Practical signal for boundary placement**: If two teams constantly need to coordinate changes because modifying one service requires modifying another, the boundary is in the wrong place. Boundaries should sit at the seams where change propagates least.

---

## Communication Patterns

How services talk to each other is one of the most consequential architectural decisions in a microservices system. The choice shapes failure modes, latency characteristics, and the cognitive model developers need to hold while working on the system.

### Synchronous Communication (REST, gRPC)

In synchronous communication, a service makes a request and waits for a response before proceeding. The caller is blocked until the callee answers.

```
Player makes move
       |
       v
  Game Service ------HTTP GET------> Auth Service
       |                                  |
       |    <-------200 OK + user---------+
       |
  (proceeds only after auth responds)
```

REST over HTTP is the dominant form. It uses the familiar request/response model of the web, is easy to debug with standard tooling, and aligns naturally with how browsers and frontends already communicate.

gRPC is an alternative developed by Google that uses Protocol Buffers (a binary serialization format) over HTTP/2. It produces smaller payloads, supports streaming, and generates strongly-typed client code from schema definitions. The trade-off is tooling complexity and reduced human readability of requests/responses.

**When synchronous makes sense**: When the caller genuinely cannot proceed without the answer. An authentication check is a good example — you cannot serve a leaderboard page without knowing whether the user is authenticated. Querying a user's profile before rendering their dashboard is another.

**The failure mode to understand**: In synchronous chains, failure cascades. If Service A calls Service B which calls Service C, and Service C is slow, Service B blocks waiting for C, and Service A blocks waiting for B. Under load, all three services can exhaust their connection pools simultaneously. This is called a cascade failure or thundering herd problem. Circuit breakers (a pattern made famous by Netflix's Hystrix library) address this by failing fast when a downstream service appears unhealthy, rather than waiting.

### Asynchronous Communication (Event-Driven, Message Queues)

In asynchronous communication, a service emits an event or message and immediately continues its work. It does not wait for any response. Interested services consume the event independently, in their own time.

```
Game Session Ends
       |
       v
  Game Service ----publishes event----> Message Broker (e.g., Kafka, RabbitMQ)
       |                                        |
  (continues,                         +---------+---------+
  does not wait)                      |                   |
                              Leaderboard Service   Analytics Service
                              (updates rankings)    (records data point)
```

The game service does not know that the leaderboard or analytics services exist. It knows only that "game session ended" is a meaningful event in its domain. The consumers subscribe to that event independently. Adding a new consumer — say, an Achievement service that checks if the player hit a milestone — requires zero changes to the game service.

**When asynchronous makes sense**: When the producer does not need the outcome to proceed. Recording a high score after a game ends is a perfect example. The player has already seen their score. Whether the leaderboard updates in 50ms or 500ms is of no consequence to the gameplay experience. Asynchronous communication also buffers against traffic spikes — if the leaderboard service goes down, the message broker retains the events and the leaderboard catches up when the service recovers.

**The failure mode to understand**: Asynchronous systems sacrifice consistency for availability. When the leaderboard service is down and catches up on a backlog of events, the leaderboard is stale — it reflects past state, not current state. This is **eventual consistency**: the system will converge to the correct state, but there is a window where different parts of the system disagree. For most game leaderboards, eventual consistency is entirely acceptable. For financial transactions, it is generally not.

**Mental Model**: Think of synchronous communication as a phone call — both parties are connected and must be available simultaneously. Asynchronous communication is like postal mail — the sender writes the letter and moves on. The recipient reads it when they can. The sender does not stare at their mailbox waiting.

---

## Service Discovery and API Gateways

### The Problem with Direct Addressing

In a monolith, there is one thing to call: your own application. In a microservices system, services need to find each other. You cannot hardcode IP addresses — services are deployed on dynamic infrastructure, instances scale up and down, and addresses change constantly.

**Service discovery** is the mechanism by which services find each other's current network location. Two patterns dominate:

- **Client-side discovery**: The calling service queries a service registry (like Consul or Eureka), which returns the current healthy instances, and the caller selects one. The caller contains the load-balancing logic.
- **Server-side discovery**: The caller makes a request to a load balancer or service mesh (like Envoy or Istio), which handles routing to healthy instances. The caller knows nothing about service topology.

Service meshes represent the current state of the art — they inject a sidecar proxy alongside every service container, and the mesh handles discovery, load balancing, circuit breaking, and mutual TLS transparently, without the services themselves needing to implement any of it.

### API Gateways

External clients — browsers, mobile apps — should not directly call individual microservices. The gateway pattern solves several problems simultaneously:

```
                         +----------------+
                         |                |
 Browser/Client -------> |   API Gateway  |
                         |                |
                         +-------+--------+
                                 |
              +------------------+------------------+
              |                  |                  |
       +------+------+   +-------+-----+   +-------+-----+
       | Auth Service|   | Game Service|   | Leaderboard |
       +-------------+   +-------------+   +-------------+
```

The gateway handles:

- **Authentication**: Verifying tokens once at the edge rather than in every service
- **Rate limiting**: Preventing individual clients from overwhelming the system
- **Request routing**: Mapping external URL paths to internal service addresses
- **Protocol translation**: Converting REST calls to gRPC calls internally, for example
- **Response aggregation**: Combining responses from multiple services into a single response (the Backend for Frontend pattern)

Without a gateway, clients must know the addresses of all services, authentication must be replicated across every service, and adding a new service requires updating clients. The gateway is the single external interface that hides internal system topology.

---

## Data Management: The Deepest Challenge

The most disruptive constraint in microservices is also the most important: **each service owns its own database, and no other service can directly query it**.

This seems extreme. It is also correct, and understanding why reveals the core tension of distributed data.

### Why Shared Databases Destroy Service Autonomy

If two services share a database, they are not independent services — they are two application modules that happen to run in separate processes. A schema change to the shared `scores` table requires coordinating deployments of both services. If the leaderboard service wants to index the `scores` table differently for read performance, it conflicts with the game service's write patterns. The database becomes the hidden coupling that all the microservices overhead was supposed to eliminate.

Service-owned data means: the leaderboard service has a database schema optimized for ranking queries. The game service has a schema optimized for fast write access during play. The analytics service might use a columnar store optimized for aggregation. Each chooses the right tool for its access patterns.

```
+------------------+    +------------------+    +------------------+
|   Game Service   |    | Leaderboard Svc  |    | Analytics Svc    |
|                  |    |                  |    |                  |
| PostgreSQL       |    | PostgreSQL       |    | ClickHouse       |
| (write-optimized)|    | (ranked queries) |    | (columnar OLAP)  |
+------------------+    +------------------+    +------------------+
         |                       ^                       ^
         |                       |                       |
         +------events via--------+---------------------+
                  message broker
```

### Eventual Consistency and the CAP Theorem

When data is distributed across services that communicate asynchronously, you lose the guarantee that all parts of the system agree on current state at any given moment. This is a fundamental consequence of distributed systems, formalized in the CAP Theorem.

The CAP Theorem states that a distributed system can provide at most two of three guarantees simultaneously:

- **Consistency**: Every read receives the most recent write or an error
- **Availability**: Every request receives a non-error response (though it may not be the most recent data)
- **Partition Tolerance**: The system continues operating when network messages between nodes are dropped or delayed

Network partitions are not optional — in any real distributed system, network failures happen. This means the real choice is between Consistency and Availability when a partition occurs.

For a leaderboard in this game, the trade-off is clear: you prefer Availability (the leaderboard always shows something, even if it is slightly stale) over Consistency (refusing to show the leaderboard at all when the game service is unreachable). A stale leaderboard is a minor annoyance. An unavailable game is a broken product.

For a financial ledger, you prefer Consistency (refuse to process a transaction rather than risk double-spending) over Availability.

**Practical implication**: In a microservices game backend, the leaderboard's view of "current best score" might lag by seconds after a game ends. This is not a bug — it is an explicit design decision that the system prioritizes availability, and eventually-consistent data is acceptable for this use case.

---

## Observability: The Prerequisite You Cannot Skip

In a monolith, debugging a slow request means looking at one application's logs and one database's query plan. In a microservices system, a single user-visible operation might traverse five services, each logging independently and each potentially contributing to the latency.

Observability is not just logging — it is the property of a system that allows you to understand its internal state from its external outputs. It requires three pillars working together.

### Distributed Tracing

A trace follows a single request through all the services it touches, recording timing and causal relationships. Each service annotates the request with its trace context (a trace ID that persists across service calls), and a tracing system like Jaeger or Zipkin aggregates these spans into a visual timeline.

```
Request: "Submit score after game ends"

[Gateway     ] |=====| 4ms
[Auth Service ]       |==| 2ms
[Game Service ]          |========| 8ms
[Leaderboard ]                    |====| 4ms
[Analytics   ]                    |======| 6ms (parallel with Leaderboard)

Total: 18ms
```

Without distributed tracing, you know the total request took 18ms but cannot determine that the Game Service's 8ms is the bottleneck, or that the Analytics and Leaderboard services ran in parallel.

### Centralized Logging

Each service writes logs locally, but those logs are immediately shipped to a centralized store (Elasticsearch, Loki, CloudWatch Logs). The trace ID is included in every log line, allowing you to retrieve all logs across all services for a single request.

This matters because individual service logs are nearly meaningless in isolation. The game service log says "processed move, score updated." The leaderboard service log says "received score event, rank calculated." Only together do they tell the story of the user's experience.

### Health Checks and Metrics

Every service exposes a health endpoint (conventionally `/health`) that returns current status. Orchestration platforms (Kubernetes) query these endpoints to determine whether to route traffic to a service instance. A service that is running but returning errors is unhealthy — the platform should route around it.

Metrics (request rates, error rates, latency percentiles) are collected and aggregated in a time-series database (Prometheus) and visualized in dashboards (Grafana). These are the early warning systems that let you observe the system degrading before it fails entirely.

**Mental Model**: Observability is to a distributed system what instruments are to an aircraft. You cannot see through the fuselage, so you instrument everything and display the readings centrally. Without instruments, you fly blind. In a microservices system with no distributed tracing, you debug blind.

---

## Applying This to the 2048 Game

This is where honest architectural judgment matters more than theoretical enthusiasm.

### What a Microservices 2048 Backend Could Look Like

If the game had a backend (the current implementation is entirely client-side), you could decompose it into services along these natural boundaries:

```
+----------------------------------------------------------+
|                      Client (React)                      |
+----------------------------------------------------------+
                              |
                      +-------+-------+
                      |   API Gateway |
                      +-------+-------+
                              |
        +---------------------+---------------------+
        |                     |                     |
+-------+------+    +---------+--------+    +-------+------+
| Auth Service |    |   Game Service   |    | Leaderboard  |
|              |    |                  |    | Service      |
| - Register   |    | - Save game state|    |              |
| - Login      |    | - Score history  |    | - Rankings   |
| - JWT verify |    | - Session mgmt   |    | - Best scores|
+--------------+    +------------------+    +--------------+
      |                     |                     |
 [User DB]            [Game Sessions DB]    [Leaderboard DB]
                             |
                     +-------+-------+
                     | Event Broker  |
                     +-------+-------+
                             |
                    +---------+---------+
                    |                   |
            [Analytics Svc]    [Achievement Svc]
            (play patterns)    (milestone rewards)
```

The Game Service fires a `game.session.ended` event when a game finishes. The Leaderboard Service and Analytics Service consume this event independently. The Achievement Service checks whether the final score triggers any milestones. None of these services know about each other.

### When Microservices Would Actually Make Sense Here

The 2048 game should adopt microservices when:

- **The team grows to multiple squads**: If one team owns game logic and another owns leaderboards, independent deployability starts paying dividends. Right now, with a single developer or small team, it adds overhead with no benefit.
- **Scaling becomes imbalanced**: If the leaderboard gets 50x the read traffic of the game engine (common in games where spectators outnumber players), you need to scale just the leaderboard. Until then, a single backend process is simpler and cheaper.
- **The services have genuinely different operational characteristics**: The game engine might need low-latency write operations during active play. The analytics service might need batch processing capability. Different requirements justify different services.

### When a Monolith Is Better for This Game

Right now, the 2048 game has no backend at all — all state lives in the React client, using `localStorage` for the best score. This is the right architecture for this application. Consider what adding microservices would require:

- Network infrastructure for inter-service communication
- A service registry or mesh
- A message broker
- Distributed tracing setup
- Multiple databases
- An API gateway
- Separate deployment pipelines for each service

For a game that one developer maintains and serves modest traffic, this is engineering theater. The operational overhead exceeds the problems being solved. A single backend service handling authentication, game state persistence, and leaderboard queries would serve this application for years before hitting constraints that microservices address.

The principle to internalize: **start with a well-structured monolith**. Modular code within a monolith — clean separation between game logic, user management, and scoring — prepares you to extract services later when you actually encounter the scaling or team coordination problems that microservices solve. The TypeScript types in this codebase (`GameState`, `Tile`, `Board`) already represent natural bounded contexts in miniature. Those boundaries would guide future service extraction.

---

## Common Misconceptions

### Misconception: Microservices are more scalable than monoliths

**Reality**: Microservices allow more granular scaling, not more scaling. A well-written monolith on modern hardware can handle enormous traffic. Netflix and Amazon moved to microservices primarily for deployment velocity and team autonomy, not because their monoliths hit absolute capacity limits.

**Why the confusion**: The association between "microservices" and "large-scale companies" leads people to believe the architecture causes the scale, when in fact the scale caused the team and coordination problems that microservices solve.

### Misconception: Each microservice should be as small as possible

**Reality**: The "micro" in microservices is a historical artifact of the naming, not a design principle. A service that is too small has too many external dependencies, requiring coordination across service boundaries for simple features. The right size is determined by business capability and team ownership, not line count.

**Why the confusion**: The name and early evangelism emphasized small size. The actual constraint is autonomy and cohesion, not size.

### Misconception: Microservices eliminate coupling

**Reality**: Microservices shift coupling from compile-time (shared code) to runtime (network contracts). Services are coupled through their APIs and event schemas. A poorly designed microservices system can be more tightly coupled than a well-designed monolith because network contracts are harder to refactor than internal function signatures.

**Why the confusion**: The physical separation of services makes them feel independent. The coupling is real but less visible.

### Misconception: You should design for microservices from the start

**Reality**: Designing service boundaries requires deep domain understanding that you typically do not have at the start of a project. Premature decomposition creates boundaries in the wrong places, resulting in services that are heavily coupled. Sam Newman, one of the leading practitioners in this space, explicitly recommends starting with a monolith.

---

## Connecting to Broader Concepts

### Relationship to Conway's Law

Melvin Conway observed in 1967 that organizations produce system designs that mirror their communication structures. Teams that communicate frequently produce tightly integrated software. Teams that communicate rarely produce loosely coupled software.

Microservices architecture is, in a meaningful sense, an application of Conway's Law as a design tool. By deciding in advance that services should be independently deployable and team-owned, you are deciding in advance how your organization should be structured. The architecture constrains the org chart, or the org chart drives the architecture. Either way, the two must align. A microservices system maintained by a single developer or a single tightly-coupled team provides almost none of the intended benefits.

### Relationship to Twelve-Factor App

The Twelve-Factor App methodology (originally from Heroku) defines a set of principles for building software-as-a-service applications that are portable and resilient. Microservices implementations almost universally follow these principles: stateless processes, configuration via environment, logs as event streams, disposability. Understanding the Twelve-Factor methodology provides a foundation for understanding how individual microservices should be internally structured.

### Future Directions

The current frontier of microservices thinking involves service meshes (Istio, Linkerd) taking over the cross-cutting concerns that were previously implemented in service code, and the emergence of serverless functions as an alternative decomposition strategy that achieves some microservices benefits with dramatically lower operational overhead for event-driven workloads.

For game backends specifically, edge computing is increasingly relevant: running lightweight game logic close to players geographically to reduce the latency that synchronous communication introduces.

---

## Summary: The Mental Model

After understanding all of this, think of microservices architecture as a system for managing organizational complexity at scale.

It is not primarily a technical decision — it is an organizational one, with technical consequences. The services map to teams, the service boundaries map to areas of domain ownership, the communication patterns map to the collaboration style between teams.

Key insights to retain:

1. **Boundaries are the hardest part**: Getting service boundaries wrong creates a distributed monolith — all the operational complexity of microservices with none of the independence benefits. Domain-Driven Design's bounded contexts are the most reliable tool for finding where those boundaries belong.

2. **The operational tax is real and front-loaded**: Distributed tracing, health checks, service discovery, message brokers, and API gateways are non-optional in a production microservices system. This infrastructure cost must be weighed against the coordination and scaling problems you are actually experiencing, not the ones you imagine experiencing at hypothetical future scale.

3. **Eventual consistency is a feature, not a bug**: Accepting that different parts of a distributed system can temporarily disagree on state is what allows each part to remain available independently. Designing data flows around this — using events for propagation, tolerating stale reads — is the skill that separates architects who thrive with microservices from those who fight it constantly.

---

## Further Exploration

- **For specifications**: See the [Microservices Architecture Reference](../reference/microservices-architecture.md)
- **For API design within microservices**: See [API Endpoints Explanation](../explanation/api-endpoints.md)
- **Foundational reading**: Martin Fowler's "Microservices" article (martinfowler.com, 2014) remains the clearest articulation of the original vision
- **Critical perspective**: "Microservices — Please Don't" by Sean Kelly, and Fowler's own "MonolithFirst" article for balance
- **Deep domain modeling**: Eric Evans, "Domain-Driven Design: Tackling Complexity in the Heart of Software" (2003)
- **Practical patterns**: Sam Newman, "Building Microservices" (2nd ed., 2021) — the most comprehensive practitioner guide
- **Distributed systems theory**: Martin Kleppmann, "Designing Data-Intensive Applications" (2017) — essential for understanding the CAP theorem, eventual consistency, and distributed data in depth
