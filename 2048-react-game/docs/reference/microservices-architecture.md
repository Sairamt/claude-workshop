# Microservices Architecture Reference

## Table of Contents

- [Service Boundary Patterns](#service-boundary-patterns)
- [Communication Protocols](#communication-protocols)
- [API Gateway](#api-gateway)
- [Service Mesh](#service-mesh)
- [Docker and Docker Compose](#docker-and-docker-compose)
- [Health Check Endpoints](#health-check-endpoints)
- [Distributed Tracing](#distributed-tracing)
- [Event Schemas](#event-schemas)
- [Service Registry and Discovery](#service-registry-and-discovery)
- [Circuit Breaker Pattern](#circuit-breaker-pattern)
- [Configuration Management](#configuration-management)
- [Game Service Specifications](#game-service-specifications)
- [Cross-References](#cross-references)

---

## Service Boundary Patterns

### Pattern Reference Table

| Pattern | Description | When to Use | Decomposition Basis |
|---|---|---|---|
| **Domain-Driven Design (DDD)** | Services align with bounded contexts in the domain model | Complex business domains with clear subdomains | Business capability |
| **Strangler Fig** | Incrementally replace legacy monolith by routing traffic to new services | Migrating existing monolith to microservices | Functional module |
| **Sidecar** | Deploy auxiliary functionality alongside a service in a separate container | Adding cross-cutting concerns (logging, proxy, auth) without code changes | Infrastructure concern |
| **Anti-Corruption Layer (ACL)** | Translator layer between a service and an external/legacy system | Integrating with third-party or legacy APIs | Integration boundary |
| **Backend for Frontend (BFF)** | Dedicated backend service per client type (mobile, web, CLI) | Clients have significantly different data shape requirements | Client type |
| **Event Sourcing** | Service state derived from an ordered log of immutable events | Audit trail required; temporal queries needed | State change stream |
| **CQRS** | Separate read (query) and write (command) models for a service | High read-to-write ratio; complex read projections | Read/write workload |
| **Saga** | Coordinate multi-service transactions via a sequence of local transactions | Distributed transactions without two-phase commit | Business transaction |

### Saga Sub-Patterns

| Sub-Pattern | Coordination Style | Failure Handling | Coupling |
|---|---|---|---|
| **Choreography Saga** | Event-driven; each service reacts to events | Compensating transactions triggered by events | Loose |
| **Orchestration Saga** | Central orchestrator sends commands to services | Orchestrator issues compensating commands | Tighter |

---

## Communication Protocols

### Protocol Comparison

| Protocol | Transport | Format | Streaming | Best For |
|---|---|---|---|---|
| **REST** | HTTP/1.1, HTTP/2 | JSON, XML | No (polling) | Public APIs, CRUD operations |
| **gRPC** | HTTP/2 | Protocol Buffers | Bidirectional | Internal services, high-throughput |
| **GraphQL** | HTTP/1.1, HTTP/2 | JSON | Subscriptions (WebSocket) | Flexible client queries, BFF layer |
| **WebSockets** | TCP (WS/WSS) | JSON, binary | Full-duplex | Real-time updates, game state sync |
| **Message Queues** | AMQP, Kafka protocol | JSON, Avro, Protobuf | Async | Decoupled async processing, event bus |

### REST Specification

```yaml
# REST API Standard Configuration
rest:
  version: "HTTP/1.1 or HTTP/2"
  content_type: "application/json"
  charset: "UTF-8"

  standard_headers:
    request:
      - "Content-Type: application/json"
      - "Accept: application/json"
      - "Authorization: Bearer <token>"
      - "X-Request-ID: <uuid>"
      - "X-Correlation-ID: <uuid>"
    response:
      - "Content-Type: application/json; charset=UTF-8"
      - "X-Request-ID: <uuid>"
      - "X-RateLimit-Limit: <integer>"
      - "X-RateLimit-Remaining: <integer>"
      - "X-RateLimit-Reset: <unix-timestamp>"

  http_methods:
    GET:    { safe: true,  idempotent: true,  body: false }
    POST:   { safe: false, idempotent: false, body: true  }
    PUT:    { safe: false, idempotent: true,  body: true  }
    PATCH:  { safe: false, idempotent: false, body: true  }
    DELETE: { safe: false, idempotent: true,  body: false }

  status_codes:
    success:
      200: "OK"
      201: "Created"
      204: "No Content"
    client_error:
      400: "Bad Request"
      401: "Unauthorized"
      403: "Forbidden"
      404: "Not Found"
      409: "Conflict"
      422: "Unprocessable Entity"
      429: "Too Many Requests"
    server_error:
      500: "Internal Server Error"
      502: "Bad Gateway"
      503: "Service Unavailable"
      504: "Gateway Timeout"
```

### gRPC Specification

```protobuf
// gRPC Service Definition — Scores Service Example
syntax = "proto3";

package scores.v1;

import "google/protobuf/timestamp.proto";

option go_package = "github.com/org/game/scores/v1";

service ScoresService {
  rpc SubmitScore(SubmitScoreRequest) returns (SubmitScoreResponse);
  rpc GetScores(GetScoresRequest) returns (stream ScoreRecord);
  rpc WatchLeaderboard(WatchRequest) returns (stream LeaderboardUpdate);
}

message SubmitScoreRequest {
  string player_id = 1;
  int64  score     = 2;
  string game_id   = 3;
}

message SubmitScoreResponse {
  string                    record_id  = 1;
  google.protobuf.Timestamp created_at = 2;
  int32                     rank       = 3;
}

message ScoreRecord {
  string                    record_id  = 1;
  string                    player_id  = 2;
  int64                     score      = 3;
  google.protobuf.Timestamp created_at = 4;
}

message GetScoresRequest {
  string player_id  = 1;
  int32  page_size  = 2;  // max: 100
  string page_token = 3;
}

message WatchRequest {
  string leaderboard_id = 1;
}

message LeaderboardUpdate {
  repeated ScoreRecord entries     = 1;
  google.protobuf.Timestamp updated_at = 2;
}
```

**gRPC Connection Configuration**:

```yaml
grpc:
  max_send_message_size: 4194304       # 4 MB in bytes
  max_recv_message_size: 4194304       # 4 MB in bytes
  keepalive_time: 30s
  keepalive_timeout: 10s
  keepalive_permit_without_calls: true
  max_connection_idle: 300s
  max_connection_age: 3600s
  max_connection_age_grace: 30s
  tls:
    enabled: true
    cert_file: /certs/server.crt
    key_file:  /certs/server.key
    ca_file:   /certs/ca.crt
```

### GraphQL Specification

```graphql
# GraphQL Schema — Leaderboard Service Example
type Query {
  leaderboard(boardId: ID!, limit: Int = 10, offset: Int = 0): Leaderboard!
  playerScore(playerId: ID!): PlayerScore
}

type Mutation {
  submitScore(input: SubmitScoreInput!): SubmitScorePayload!
}

type Subscription {
  leaderboardUpdated(boardId: ID!): LeaderboardUpdate!
}

type Leaderboard {
  id:      ID!
  entries: [LeaderboardEntry!]!
  total:   Int!
  updatedAt: String!
}

type LeaderboardEntry {
  rank:     Int!
  player:   Player!
  score:    Int!
  recordedAt: String!
}

type Player {
  id:       ID!
  username: String!
  avatarUrl: String
}

input SubmitScoreInput {
  playerId: ID!
  score:    Int!
  boardId:  ID!
}

type SubmitScorePayload {
  record: LeaderboardEntry
  errors: [UserError!]
}

type UserError {
  field:   String
  message: String!
}

type LeaderboardUpdate {
  boardId: ID!
  entries: [LeaderboardEntry!]!
}
```

**GraphQL Endpoint Configuration**:

| Parameter | Value | Description |
|---|---|---|
| Endpoint | `POST /graphql` | Single endpoint for all operations |
| Introspection | Disabled in production | Prevents schema exposure |
| Depth limit | 10 | Maximum query nesting depth |
| Complexity limit | 1000 | Maximum query complexity score |
| Query timeout | 30s | Maximum execution time |
| Persisted queries | Recommended | Reduces payload size |

### WebSocket Specification

```json
{
  "protocol": "wss",
  "path": "/ws/game-state",
  "subprotocols": ["game-state-v1"],
  "ping_interval_ms": 25000,
  "ping_timeout_ms": 5000,
  "max_message_size_bytes": 65536,
  "message_envelope": {
    "type": "object",
    "required": ["type", "payload"],
    "properties": {
      "type":          { "type": "string" },
      "payload":       { "type": "object" },
      "correlationId": { "type": "string", "format": "uuid" },
      "timestamp":     { "type": "string", "format": "date-time" }
    }
  },
  "message_types": {
    "client_to_server": [
      "GAME_MOVE",
      "GAME_PAUSE",
      "GAME_RESUME",
      "PING"
    ],
    "server_to_client": [
      "STATE_UPDATE",
      "GAME_OVER",
      "SCORE_UPDATE",
      "ERROR",
      "PONG"
    ]
  }
}
```

### Message Queue Configuration

#### RabbitMQ (AMQP 0-9-1)

```yaml
rabbitmq:
  connection:
    host: rabbitmq
    port: 5672
    vhost: /game
    username: ${RABBITMQ_USER}
    password: ${RABBITMQ_PASS}
    heartbeat: 60
    connection_timeout: 10s

  exchanges:
    game_events:
      type: topic
      durable: true
      auto_delete: false
      arguments:
        x-message-ttl: 86400000        # 24 hours in ms

  queues:
    score_submissions:
      durable: true
      exclusive: false
      auto_delete: false
      arguments:
        x-dead-letter-exchange: dlx.game_events
        x-dead-letter-routing-key: dead.score_submissions
        x-max-length: 10000
        x-message-ttl: 3600000

  bindings:
    - exchange: game_events
      queue: score_submissions
      routing_key: "game.score.#"
```

#### Apache Kafka

```yaml
kafka:
  bootstrap_servers:
    - kafka-1:9092
    - kafka-2:9092
    - kafka-3:9092

  producer:
    acks: all                   # all ISR replicas must acknowledge
    retries: 3
    retry_backoff_ms: 1000
    batch_size: 16384
    linger_ms: 5
    compression_type: snappy
    max_in_flight_requests_per_connection: 5

  consumer:
    group_id: leaderboard-service
    auto_offset_reset: earliest
    enable_auto_commit: false
    max_poll_records: 500
    session_timeout_ms: 30000
    heartbeat_interval_ms: 10000

  topics:
    game-score-submitted:
      partitions: 12
      replication_factor: 3
      retention_ms: 604800000  # 7 days
    game-state-updated:
      partitions: 6
      replication_factor: 3
      retention_ms: 86400000   # 1 day
    auth-events:
      partitions: 4
      replication_factor: 3
      retention_ms: 2592000000 # 30 days
```

---

## API Gateway

### Configuration Options

```yaml
# API Gateway — nginx / Kong / AWS API Gateway structure
api_gateway:
  listen:
    http_port: 80
    https_port: 443
    tls:
      protocols: [TLSv1.2, TLSv1.3]
      ciphers: ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-GCM-SHA256
      cert: /certs/gateway.crt
      key:  /certs/gateway.key

  rate_limiting:
    enabled: true
    default_limit: 100
    default_window: 60s
    strategy: sliding_window       # fixed_window | sliding_window | token_bucket
    key_by: ip                     # ip | user_id | api_key
    per_route_overrides:
      /api/auth/login:
        limit: 10
        window: 60s
      /api/scores:
        limit: 50
        window: 60s

  authentication:
    jwt:
      enabled: true
      header: Authorization
      scheme: Bearer
      algorithm: RS256
      jwks_uri: http://auth-service:8080/.well-known/jwks.json
      cache_ttl: 300s
      claims_to_headers:
        sub: X-User-ID
        roles: X-User-Roles

  cors:
    enabled: true
    allow_origins:
      - https://game.example.com
      - https://*.cloudfront.net
    allow_methods: [GET, POST, PUT, PATCH, DELETE, OPTIONS]
    allow_headers:
      - Content-Type
      - Authorization
      - X-Request-ID
    expose_headers:
      - X-RateLimit-Limit
      - X-RateLimit-Remaining
    max_age: 3600
    allow_credentials: true

  request_transformation:
    add_headers:
      X-Gateway-Version: "1.0"
      X-Forwarded-For: $remote_addr
    remove_headers:
      - X-Internal-Token

  timeouts:
    connect_timeout: 5s
    read_timeout: 30s
    write_timeout: 30s
    idle_timeout: 60s
```

### Routing Rules

```yaml
routes:
  - name: auth-service
    path_prefix: /api/auth
    strip_prefix: false
    upstream: http://auth-service:8080
    methods: [GET, POST]
    plugins:
      - rate_limit
      - cors

  - name: scores-service
    path_prefix: /api/scores
    strip_prefix: false
    upstream: http://scores-service:8081
    methods: [GET, POST]
    plugins:
      - jwt_auth
      - rate_limit
      - cors

  - name: leaderboard-service
    path_prefix: /api/leaderboard
    strip_prefix: false
    upstream: http://leaderboard-service:8082
    methods: [GET]
    cache:
      enabled: true
      ttl: 10s
      key_template: "leaderboard:${uri}:${query}"
    plugins:
      - rate_limit
      - cors
      - response_cache

  - name: game-state-service
    path_prefix: /api/game
    strip_prefix: false
    upstream: http://game-state-service:8083
    methods: [GET, POST, PUT, DELETE]
    plugins:
      - jwt_auth
      - rate_limit
      - cors

  - name: game-state-ws
    path_prefix: /ws/game-state
    upgrade: websocket
    upstream: ws://game-state-service:8083
    plugins:
      - jwt_auth

  - name: health
    path_prefix: /health
    upstream: http://health-aggregator:8090
    auth_bypass: true
    methods: [GET]
```

### Upstream Load Balancing

```yaml
upstreams:
  auth-service:
    algorithm: round_robin     # round_robin | least_conn | ip_hash | random
    health_check:
      path: /health/ready
      interval: 10s
      timeout: 5s
      healthy_threshold: 2
      unhealthy_threshold: 3
    targets:
      - host: auth-service-1
        port: 8080
        weight: 100
      - host: auth-service-2
        port: 8080
        weight: 100
```

---

## Service Mesh

### Istio Configuration

#### VirtualService

```yaml
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: scores-service-vs
  namespace: game
spec:
  hosts:
    - scores-service
  http:
    - name: scores-canary
      match:
        - headers:
            x-canary:
              exact: "true"
      route:
        - destination:
            host: scores-service
            subset: v2
          weight: 100

    - name: scores-stable
      route:
        - destination:
            host: scores-service
            subset: v1
          weight: 90
        - destination:
            host: scores-service
            subset: v2
          weight: 10
      timeout: 10s
      retries:
        attempts: 3
        perTryTimeout: 3s
        retryOn: gateway-error,connect-failure,retriable-4xx
      fault:
        delay:
          percentage:
            value: 0.1
          fixedDelay: 5s
```

#### DestinationRule

```yaml
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: scores-service-dr
  namespace: game
spec:
  host: scores-service
  trafficPolicy:
    connectionPool:
      tcp:
        maxConnections: 100
      http:
        http1MaxPendingRequests: 1000
        http2MaxRequests: 1000
        maxRequestsPerConnection: 10
        maxRetries: 3
        connectTimeout: 5s
        h2UpgradePolicy: UPGRADE
    outlierDetection:
      consecutive5xxErrors: 5
      consecutiveGatewayErrors: 5
      interval: 30s
      baseEjectionTime: 30s
      maxEjectionPercent: 50
      minHealthPercent: 30
    loadBalancer:
      simple: LEAST_CONN
    tls:
      mode: ISTIO_MUTUAL
  subsets:
    - name: v1
      labels:
        version: v1
    - name: v2
      labels:
        version: v2
```

#### PeerAuthentication (mTLS)

```yaml
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: game-namespace-mtls
  namespace: game
spec:
  mtls:
    mode: STRICT
```

#### AuthorizationPolicy

```yaml
apiVersion: security.istio.io/v1beta1
kind: AuthorizationPolicy
metadata:
  name: scores-service-authz
  namespace: game
spec:
  selector:
    matchLabels:
      app: scores-service
  rules:
    - from:
        - source:
            principals:
              - cluster.local/ns/game/sa/api-gateway
              - cluster.local/ns/game/sa/leaderboard-service
      to:
        - operation:
            methods: [GET, POST]
            paths: [/api/scores*]
```

### Linkerd Configuration

```yaml
# Linkerd ServiceProfile
apiVersion: linkerd.io/v1alpha2
kind: ServiceProfile
metadata:
  name: scores-service.game.svc.cluster.local
  namespace: game
spec:
  routes:
    - name: "POST /api/scores"
      condition:
        method: POST
        pathRegex: /api/scores
      responseClasses:
        - condition:
            status:
              min: 500
              max: 599
          isFailure: true
      timeout: 10s
      retryBudget:
        retryRatio: 0.2
        minRetriesPerSecond: 10
        ttl: 10s

    - name: "GET /api/scores/{playerId}"
      condition:
        method: GET
        pathRegex: /api/scores/[^/]+
      isRetryable: true
      timeout: 5s
```

---

## Docker and Docker Compose

### Dockerfile — Node.js Service Template

```dockerfile
# syntax=docker/dockerfile:1.4
FROM node:20-alpine AS base
WORKDIR /app
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 --ingroup nodejs appuser

# ---- Dependencies ----
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --only=production && npm cache clean --force

# ---- Build ----
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json .
COPY src ./src
RUN npm run build

# ---- Production ----
FROM base AS production
ENV NODE_ENV=production
COPY --from=deps  /app/node_modules ./node_modules
COPY --from=build /app/dist         ./dist
USER appuser
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:8080/health/live || exit 1
ENTRYPOINT ["node", "dist/index.js"]
```

### Docker Compose — Full Game Stack

```yaml
# docker-compose.yml
version: "3.9"

networks:
  game-net:
    driver: bridge

volumes:
  postgres-data:
  redis-data:
  rabbitmq-data:

services:

  # ─── Infrastructure ─────────────────────────────────────────────

  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    networks: [game-net]
    volumes:
      - postgres-data:/var/lib/postgresql/data
    environment:
      POSTGRES_USER:     ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB:       game
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d game"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    networks: [game-net]
    command: redis-server --requirepass ${REDIS_PASSWORD} --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis-data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "--no-auth-warning", "-a", "${REDIS_PASSWORD}", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

  rabbitmq:
    image: rabbitmq:3.13-management-alpine
    restart: unless-stopped
    networks: [game-net]
    volumes:
      - rabbitmq-data:/var/lib/rabbitmq
    environment:
      RABBITMQ_DEFAULT_USER: ${RABBITMQ_USER}
      RABBITMQ_DEFAULT_PASS: ${RABBITMQ_PASS}
      RABBITMQ_DEFAULT_VHOST: /game
    ports:
      - "5672:5672"
      - "15672:15672"
    healthcheck:
      test: rabbitmq-diagnostics -q ping
      interval: 15s
      timeout: 10s
      retries: 5
      start_period: 30s

  # ─── Application Services ────────────────────────────────────────

  auth-service:
    build:
      context: ./services/auth
      target: production
    restart: unless-stopped
    networks: [game-net]
    depends_on:
      postgres:   { condition: service_healthy }
      redis:      { condition: service_healthy }
    environment:
      PORT:             8080
      DATABASE_URL:     postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/game
      REDIS_URL:        redis://:${REDIS_PASSWORD}@redis:6379/0
      JWT_PRIVATE_KEY:  ${JWT_PRIVATE_KEY}
      JWT_PUBLIC_KEY:   ${JWT_PUBLIC_KEY}
      JWT_EXPIRY:       900
    ports:
      - "8080:8080"
    deploy:
      resources:
        limits:   { cpus: "0.5", memory: 256M }
        reservations: { cpus: "0.1", memory: 64M }

  scores-service:
    build:
      context: ./services/scores
      target: production
    restart: unless-stopped
    networks: [game-net]
    depends_on:
      postgres:   { condition: service_healthy }
      rabbitmq:   { condition: service_healthy }
      auth-service: { condition: service_healthy }
    environment:
      PORT:          8081
      DATABASE_URL:  postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/game
      RABBITMQ_URL:  amqp://${RABBITMQ_USER}:${RABBITMQ_PASS}@rabbitmq:5672/game
      AUTH_JWKS_URI: http://auth-service:8080/.well-known/jwks.json
    ports:
      - "8081:8081"
    deploy:
      resources:
        limits:   { cpus: "0.5", memory: 256M }
        reservations: { cpus: "0.1", memory: 64M }

  leaderboard-service:
    build:
      context: ./services/leaderboard
      target: production
    restart: unless-stopped
    networks: [game-net]
    depends_on:
      postgres:   { condition: service_healthy }
      redis:      { condition: service_healthy }
      rabbitmq:   { condition: service_healthy }
    environment:
      PORT:         8082
      DATABASE_URL: postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/game
      REDIS_URL:    redis://:${REDIS_PASSWORD}@redis:6379/1
      RABBITMQ_URL: amqp://${RABBITMQ_USER}:${RABBITMQ_PASS}@rabbitmq:5672/game
    ports:
      - "8082:8082"
    deploy:
      resources:
        limits:   { cpus: "0.5", memory: 512M }
        reservations: { cpus: "0.1", memory: 128M }

  game-state-service:
    build:
      context: ./services/game-state
      target: production
    restart: unless-stopped
    networks: [game-net]
    depends_on:
      redis:      { condition: service_healthy }
      rabbitmq:   { condition: service_healthy }
      auth-service: { condition: service_healthy }
    environment:
      PORT:          8083
      REDIS_URL:     redis://:${REDIS_PASSWORD}@redis:6379/2
      RABBITMQ_URL:  amqp://${RABBITMQ_USER}:${RABBITMQ_PASS}@rabbitmq:5672/game
      AUTH_JWKS_URI: http://auth-service:8080/.well-known/jwks.json
      WS_MAX_CONNECTIONS: 10000
    ports:
      - "8083:8083"
    deploy:
      resources:
        limits:   { cpus: "1.0", memory: 512M }
        reservations: { cpus: "0.25", memory: 128M }

  api-gateway:
    image: kong:3.6-alpine
    restart: unless-stopped
    networks: [game-net]
    depends_on:
      auth-service:       { condition: service_healthy }
      scores-service:     { condition: service_healthy }
      leaderboard-service: { condition: service_healthy }
      game-state-service: { condition: service_healthy }
    environment:
      KONG_DATABASE:         "off"
      KONG_DECLARATIVE_CONFIG: /kong/kong.yml
      KONG_PROXY_LISTEN:     0.0.0.0:80, 0.0.0.0:443 ssl
      KONG_ADMIN_LISTEN:     127.0.0.1:8001
    volumes:
      - ./config/kong.yml:/kong/kong.yml:ro
      - ./certs:/certs:ro
    ports:
      - "80:80"
      - "443:443"
```

---

## Health Check Endpoints

### Endpoint Specifications

| Endpoint | Method | Purpose | Response Codes |
|---|---|---|---|
| `GET /health/live` | GET | Liveness probe — is the process alive? | 200, 503 |
| `GET /health/ready` | GET | Readiness probe — can accept traffic? | 200, 503 |
| `GET /health/startup` | GET | Startup probe — has initialization completed? | 200, 503 |
| `GET /health` | GET | Aggregate health — full status summary | 200, 207, 503 |

### Response Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema",
  "type": "object",
  "required": ["status", "timestamp"],
  "properties": {
    "status": {
      "type": "string",
      "enum": ["healthy", "degraded", "unhealthy"]
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "version": {
      "type": "string",
      "description": "Service version string"
    },
    "uptime_seconds": {
      "type": "number"
    },
    "checks": {
      "type": "object",
      "additionalProperties": {
        "type": "object",
        "required": ["status"],
        "properties": {
          "status":        { "type": "string", "enum": ["healthy", "degraded", "unhealthy"] },
          "latency_ms":    { "type": "number" },
          "message":       { "type": "string" },
          "last_checked":  { "type": "string", "format": "date-time" }
        }
      }
    }
  }
}
```

**Example Response (200 OK)**:

```json
{
  "status": "healthy",
  "timestamp": "2026-07-03T12:00:00.000Z",
  "version": "1.4.2",
  "uptime_seconds": 3600,
  "checks": {
    "database": {
      "status": "healthy",
      "latency_ms": 2.1
    },
    "redis": {
      "status": "healthy",
      "latency_ms": 0.8
    },
    "rabbitmq": {
      "status": "degraded",
      "latency_ms": 210.4,
      "message": "High queue depth detected"
    }
  }
}
```

**Example Response (503 Service Unavailable)**:

```json
{
  "status": "unhealthy",
  "timestamp": "2026-07-03T12:00:00.000Z",
  "checks": {
    "database": {
      "status": "unhealthy",
      "message": "Connection refused",
      "last_checked": "2026-07-03T11:59:55.000Z"
    }
  }
}
```

### Kubernetes Probe Configuration

```yaml
# Kubernetes probe spec for a game microservice
livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
    httpHeaders:
      - name: Accept
        value: application/json
  initialDelaySeconds: 15
  periodSeconds: 20
  timeoutSeconds: 5
  failureThreshold: 3
  successThreshold: 1

readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
  initialDelaySeconds: 10
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 3
  successThreshold: 1

startupProbe:
  httpGet:
    path: /health/startup
    port: 8080
  initialDelaySeconds: 5
  periodSeconds: 5
  failureThreshold: 30   # allows up to 150s for startup
  successThreshold: 1
```

---

## Distributed Tracing

### OpenTelemetry Specification

#### Trace Structure

| Field | Type | Description |
|---|---|---|
| `traceId` | 16-byte hex string | Globally unique trace identifier |
| `spanId` | 8-byte hex string | Span identifier, unique within the trace |
| `parentSpanId` | 8-byte hex string | Span ID of the parent span; absent for root spans |
| `name` | string | Human-readable operation name |
| `kind` | enum | `INTERNAL`, `SERVER`, `CLIENT`, `PRODUCER`, `CONSUMER` |
| `startTimeUnixNano` | uint64 | Start time in nanoseconds since Unix epoch |
| `endTimeUnixNano` | uint64 | End time in nanoseconds since Unix epoch |
| `attributes` | key-value map | Span-level metadata |
| `events` | array | Time-stamped events within the span |
| `links` | array | References to related spans in other traces |
| `status` | object | `{ code: UNSET|OK|ERROR, message: string }` |

#### Standard Span Attributes (Semantic Conventions)

**HTTP Server Spans**:

| Attribute | Type | Example |
|---|---|---|
| `http.method` | string | `"POST"` |
| `http.url` | string | `"https://api.example.com/scores"` |
| `http.target` | string | `"/scores"` |
| `http.host` | string | `"api.example.com"` |
| `http.scheme` | string | `"https"` |
| `http.status_code` | int | `201` |
| `http.user_agent` | string | `"Mozilla/5.0 ..."` |
| `http.request_content_length` | int | `128` |
| `net.peer.ip` | string | `"192.168.1.1"` |
| `net.peer.port` | int | `443` |

**Database Spans**:

| Attribute | Type | Example |
|---|---|---|
| `db.system` | string | `"postgresql"` |
| `db.name` | string | `"game"` |
| `db.operation` | string | `"INSERT"` |
| `db.statement` | string | `"INSERT INTO scores ..."` |
| `db.user` | string | `"app_user"` |
| `net.peer.name` | string | `"postgres"` |
| `net.peer.port` | int | `5432` |

**Messaging Spans**:

| Attribute | Type | Example |
|---|---|---|
| `messaging.system` | string | `"rabbitmq"` |
| `messaging.destination` | string | `"score_submissions"` |
| `messaging.destination_kind` | string | `"queue"` |
| `messaging.protocol` | string | `"AMQP"` |
| `messaging.protocol_version` | string | `"0.9.1"` |
| `messaging.message_id` | string | `"<uuid>"` |

#### Propagation Headers

**W3C TraceContext (recommended)**:

```
traceparent: 00-{traceId}-{spanId}-{flags}
```

| Component | Length | Description |
|---|---|---|
| version | 2 hex chars | Always `00` |
| traceId | 32 hex chars | 16-byte trace identifier |
| spanId | 16 hex chars | 8-byte span identifier |
| flags | 2 hex chars | `01` = sampled, `00` = not sampled |

**Example**:
```
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

**W3C TraceState**:

```
tracestate: {vendor1}={value1},{vendor2}={value2}
```

| Field | Max Length | Description |
|---|---|---|
| Key | 256 chars | Vendor identifier (`[a-z][a-z0-9_-*/]{0,255}`) |
| Value | 256 chars | Opaque vendor-specific string |
| List entries | 32 | Maximum entries per header |

**Example**:
```
tracestate: datadog=s:1;o:rum,rojo=00f067aa0ba902b7
```

**B3 Headers (legacy)**:

| Header | Example |
|---|---|
| `X-B3-TraceId` | `4bf92f3577b34da6a3ce929d0e0e4736` |
| `X-B3-SpanId` | `00f067aa0ba902b7` |
| `X-B3-ParentSpanId` | `b9c7c989f97918e1` |
| `X-B3-Sampled` | `1` (sampled) or `0` (not sampled) |
| `X-B3-Flags` | `1` (debug) |

#### OpenTelemetry Collector Configuration

```yaml
# otel-collector-config.yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 1s
    send_batch_size: 1024
  memory_limiter:
    check_interval: 1s
    limit_mib: 256
    spike_limit_mib: 64
  resource:
    attributes:
      - key: deployment.environment
        value: ${ENVIRONMENT}
        action: upsert

exporters:
  jaeger:
    endpoint: jaeger:14250
    tls:
      insecure: true
  otlp/tempo:
    endpoint: tempo:4317
    tls:
      insecure: true

service:
  pipelines:
    traces:
      receivers:  [otlp]
      processors: [memory_limiter, batch, resource]
      exporters:  [jaeger, otlp/tempo]
```

---

## Event Schemas

### CloudEvents Specification (v1.0)

#### Required Attributes

| Attribute | Type | Description | Example |
|---|---|---|---|
| `specversion` | string | CloudEvents spec version | `"1.0"` |
| `id` | string | Unique event identifier (UUID) | `"6e8bc430-9c3a-11d9-9669-0800200c9a66"` |
| `source` | URI reference | Event originator | `"/services/scores-service"` |
| `type` | string | Event type (reverse-DNS) | `"com.example.game.score.submitted"` |

#### Optional Attributes

| Attribute | Type | Description | Example |
|---|---|---|---|
| `subject` | string | Subject of the event | `"player/abc123"` |
| `time` | RFC3339 timestamp | Event occurrence time | `"2026-07-03T12:00:00Z"` |
| `datacontenttype` | string | MIME type of `data` | `"application/json"` |
| `dataschema` | URI | Schema URI for `data` | `"https://schemas.example.com/score-submitted.json"` |
| `traceparent` | string | W3C TraceContext | `"00-4bf92f3..."`  |

#### Game Event Type Registry

| Event Type | Source Service | Subject Pattern | Description |
|---|---|---|---|
| `com.example.game.user.registered` | `auth-service` | `user/{userId}` | New user registered |
| `com.example.game.user.login` | `auth-service` | `user/{userId}` | User authenticated |
| `com.example.game.score.submitted` | `scores-service` | `player/{playerId}` | Score recorded |
| `com.example.game.leaderboard.updated` | `leaderboard-service` | `leaderboard/{boardId}` | Leaderboard recalculated |
| `com.example.game.state.saved` | `game-state-service` | `game/{gameId}` | Game state persisted |
| `com.example.game.state.completed` | `game-state-service` | `game/{gameId}` | Game session ended |

#### CloudEvent — Score Submitted

```json
{
  "specversion":      "1.0",
  "id":               "d3b07384-d113-4ec6-9a03-bf0a1f3b88d9",
  "source":           "/services/scores-service",
  "type":             "com.example.game.score.submitted",
  "subject":          "player/abc123",
  "time":             "2026-07-03T12:00:00.000Z",
  "datacontenttype":  "application/json",
  "dataschema":       "https://schemas.example.com/game/score-submitted/v1.json",
  "traceparent":      "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
  "data": {
    "playerId":   "abc123",
    "score":      2048,
    "boardSize":  4,
    "duration_s": 342,
    "gameId":     "game-xyz789",
    "recordedAt": "2026-07-03T12:00:00.000Z"
  }
}
```

---

## Service Registry and Discovery

### Consul Configuration

```hcl
# Consul service definition
service {
  name = "scores-service"
  id   = "scores-service-1"
  port = 8081
  tags = ["game", "v1"]

  meta {
    version = "1.4.2"
    environment = "production"
  }

  check {
    id       = "scores-service-health"
    name     = "HTTP Health on port 8081"
    http     = "http://localhost:8081/health/ready"
    interval = "10s"
    timeout  = "5s"
    deregister_critical_service_after = "60s"
  }

  connect {
    sidecar_service {
      proxy {
        upstreams {
          destination_name = "postgres"
          local_bind_port  = 5432
        }
        upstreams {
          destination_name = "redis"
          local_bind_port  = 6379
        }
      }
    }
  }
}
```

**Consul DNS Query Patterns**:

| Query Format | Description |
|---|---|
| `<service>.service.consul` | Any healthy instance of service |
| `<tag>.<service>.service.consul` | Instances with specific tag |
| `<service>.service.<datacenter>.consul` | Instances in specific datacenter |
| `_<service>._tcp.service.consul` | SRV record with port information |

### Kubernetes Service Specification

```yaml
# ClusterIP Service
apiVersion: v1
kind: Service
metadata:
  name: scores-service
  namespace: game
  labels:
    app: scores-service
    version: v1
spec:
  selector:
    app: scores-service
  ports:
    - name: http
      port: 80
      targetPort: 8081
      protocol: TCP
    - name: grpc
      port: 9090
      targetPort: 9090
      protocol: TCP
  type: ClusterIP

---
# Headless Service (for StatefulSets or direct pod addressing)
apiVersion: v1
kind: Service
metadata:
  name: scores-service-headless
  namespace: game
spec:
  selector:
    app: scores-service
  clusterIP: None
  ports:
    - port: 80
      targetPort: 8081

---
# External Service (NodePort)
apiVersion: v1
kind: Service
metadata:
  name: api-gateway-external
  namespace: game
spec:
  selector:
    app: api-gateway
  ports:
    - name: http
      port: 80
      targetPort: 80
      nodePort: 30080
    - name: https
      port: 443
      targetPort: 443
      nodePort: 30443
  type: NodePort
```

**Kubernetes DNS Resolution Patterns**:

| Pattern | Resolves To |
|---|---|
| `<service>` | Same namespace |
| `<service>.<namespace>` | Specific namespace |
| `<service>.<namespace>.svc` | Fully qualified within cluster |
| `<service>.<namespace>.svc.cluster.local` | Canonical FQDN |

---

## Circuit Breaker Pattern

### Parameter Reference

| Parameter | Type | Description | Typical Range |
|---|---|---|---|
| `failure_rate_threshold` | float (%) | % of failures to open the circuit | 50–80 |
| `slow_call_rate_threshold` | float (%) | % of slow calls to open the circuit | 50–100 |
| `slow_call_duration_threshold` | duration | Request duration classified as "slow" | 1s–30s |
| `sliding_window_type` | enum | `COUNT_BASED` or `TIME_BASED` | — |
| `sliding_window_size` | integer | # of calls (count) or seconds (time) | 10–100 |
| `minimum_number_of_calls` | integer | Min calls before evaluating thresholds | 5–20 |
| `wait_duration_in_open_state` | duration | Time to stay OPEN before transitioning to HALF_OPEN | 30s–120s |
| `permitted_number_of_calls_in_half_open_state` | integer | Trial calls in HALF_OPEN state | 3–10 |
| `automatic_transition_from_open_to_half_open` | boolean | Auto-transition after wait duration | true/false |
| `record_exceptions` | list | Exception types that count as failures | — |
| `ignore_exceptions` | list | Exception types excluded from tracking | — |

### Circuit Breaker States

| State | Description | Transition Condition |
|---|---|---|
| `CLOSED` | Normal operation; calls pass through | Failure rate exceeds threshold → OPEN |
| `OPEN` | Circuit is tripped; calls are rejected immediately | Wait duration elapsed → HALF_OPEN |
| `HALF_OPEN` | Trial period; limited calls pass through | All trial calls succeed → CLOSED; any failure → OPEN |
| `DISABLED` | Circuit breaker disabled; all calls pass through | Manual only |
| `FORCED_OPEN` | Circuit forced open; all calls rejected | Manual only |

### Configuration Example (Resilience4j)

```yaml
resilience4j:
  circuitbreaker:
    instances:
      scores-service:
        failure-rate-threshold: 60
        slow-call-rate-threshold: 80
        slow-call-duration-threshold: 5s
        sliding-window-type: COUNT_BASED
        sliding-window-size: 20
        minimum-number-of-calls: 10
        wait-duration-in-open-state: 60s
        permitted-number-of-calls-in-half-open-state: 5
        automatic-transition-from-open-to-half-open-enabled: true
        record-exceptions:
          - java.io.IOException
          - java.util.concurrent.TimeoutException
        ignore-exceptions:
          - com.example.game.exception.BusinessValidationException

      leaderboard-service:
        failure-rate-threshold: 50
        sliding-window-size: 50
        minimum-number-of-calls: 20
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 10

  retry:
    instances:
      scores-service:
        max-attempts: 3
        wait-duration: 1s
        exponential-backoff-multiplier: 2
        exponential-max-wait-duration: 10s
        retry-exceptions:
          - java.io.IOException
          - java.util.concurrent.TimeoutException

  bulkhead:
    instances:
      scores-service:
        max-concurrent-calls: 50
        max-wait-duration: 500ms

  timelimiter:
    instances:
      scores-service:
        timeout-duration: 10s
        cancel-running-future: true
```

---

## Configuration Management

### 12-Factor App Environment Variables

#### Factor III: Config — All config in environment

| Principle | Requirement |
|---|---|
| Store config in environment | No config literals in code |
| Strict separation of config from code | Config varies across deploys; code does not |
| Environment-based configuration | Dev, staging, prod use same code, different env vars |
| No credentials in version control | Never commit secrets to source |

#### Variable Naming Convention

```
{SERVICE_PREFIX}_{CATEGORY}_{SETTING}
```

**Examples**: `AUTH_JWT_SECRET`, `SCORES_DB_POOL_SIZE`, `LEADERBOARD_REDIS_TTL`

### Environment Variable Reference — All Services

#### Common Variables (all services)

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `NODE_ENV` | string | No | `development` | Runtime environment: `development`, `staging`, `production` |
| `PORT` | integer | No | `8080` | HTTP server port |
| `LOG_LEVEL` | string | No | `info` | `debug`, `info`, `warn`, `error` |
| `LOG_FORMAT` | string | No | `json` | `json` or `text` |
| `CORS_ORIGINS` | string | No | `*` | Comma-separated allowed origins |
| `REQUEST_TIMEOUT_MS` | integer | No | `30000` | Global request timeout |
| `GRACEFUL_SHUTDOWN_TIMEOUT_MS` | integer | No | `10000` | Drain timeout on SIGTERM |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | string | No | — | OpenTelemetry collector endpoint |
| `OTEL_SERVICE_NAME` | string | No | Hostname | Service name for traces |
| `OTEL_TRACES_SAMPLER` | string | No | `parentbased_traceidratio` | Sampling strategy |
| `OTEL_TRACES_SAMPLER_ARG` | float | No | `1.0` | Sampling rate 0.0–1.0 |

#### Auth Service Variables

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `DATABASE_URL` | string | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | string | Yes | — | Redis connection string |
| `JWT_PRIVATE_KEY` | string | Yes | — | RS256 private key (PEM or base64) |
| `JWT_PUBLIC_KEY` | string | Yes | — | RS256 public key (PEM or base64) |
| `JWT_EXPIRY` | integer | No | `900` | Access token TTL in seconds |
| `JWT_REFRESH_EXPIRY` | integer | No | `2592000` | Refresh token TTL in seconds |
| `BCRYPT_ROUNDS` | integer | No | `12` | bcrypt hash cost factor |
| `SESSION_SECRET` | string | Yes | — | Session signing secret |
| `RATE_LIMIT_LOGIN` | integer | No | `10` | Login attempts per minute |

#### Scores Service Variables

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `DATABASE_URL` | string | Yes | — | PostgreSQL connection string |
| `RABBITMQ_URL` | string | Yes | — | AMQP connection string |
| `AUTH_JWKS_URI` | string | Yes | — | Auth service JWKS endpoint |
| `DB_POOL_MIN` | integer | No | `2` | Min DB pool connections |
| `DB_POOL_MAX` | integer | No | `10` | Max DB pool connections |
| `SCORES_PAGE_SIZE_MAX` | integer | No | `100` | Maximum page size for score queries |
| `SCORES_RABBITMQ_EXCHANGE` | string | No | `game_events` | Exchange name for score events |

#### Leaderboard Service Variables

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `DATABASE_URL` | string | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | string | Yes | — | Redis connection string |
| `RABBITMQ_URL` | string | Yes | — | AMQP connection string |
| `LEADERBOARD_CACHE_TTL` | integer | No | `10` | Leaderboard cache TTL in seconds |
| `LEADERBOARD_MAX_ENTRIES` | integer | No | `100` | Maximum entries per board |
| `LEADERBOARD_RECOMPUTE_INTERVAL` | integer | No | `60` | Recompute interval in seconds |
| `LEADERBOARD_REDIS_DB` | integer | No | `1` | Redis database index |

#### Game State Service Variables

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `REDIS_URL` | string | Yes | — | Redis connection string |
| `RABBITMQ_URL` | string | Yes | — | AMQP connection string |
| `AUTH_JWKS_URI` | string | Yes | — | Auth service JWKS endpoint |
| `GAME_STATE_TTL` | integer | No | `86400` | Game state TTL in seconds |
| `WS_MAX_CONNECTIONS` | integer | No | `10000` | Max concurrent WebSocket connections |
| `WS_HEARTBEAT_INTERVAL` | integer | No | `25000` | Heartbeat interval in ms |
| `GAME_TILE_VALUES` | string | No | `2,4` | Comma-separated initial tile values |
| `GAME_BOARD_SIZE` | integer | No | `4` | Grid size (NxN) |

### Secrets Management

| Secret Type | Storage Recommendation | Rotation |
|---|---|---|
| Database passwords | Vault, AWS Secrets Manager, K8s Secrets | 90 days |
| JWT private keys | Vault, AWS Secrets Manager | On compromise or annually |
| API keys (third-party) | Vault, environment injection | Per vendor policy |
| TLS certificates | cert-manager (K8s), ACM (AWS) | 90 days (Let's Encrypt) |
| Session secrets | Vault, K8s Secrets | 180 days |
| Message queue credentials | Vault, K8s Secrets | 90 days |

---

## Game Service Specifications

### Auth Service

| Attribute | Value |
|---|---|
| **Service Name** | `auth-service` |
| **Version** | `1.x` |
| **Port** | `8080` |
| **Protocol** | REST (HTTP/HTTPS) |
| **Database** | PostgreSQL (users, sessions, tokens) |
| **Cache** | Redis (session store, rate limit counters) |
| **Events Published** | `com.example.game.user.registered`, `com.example.game.user.login` |
| **Events Consumed** | None |
| **Health Endpoint** | `GET /health/ready` |
| **JWKS Endpoint** | `GET /.well-known/jwks.json` |

**REST Endpoints**:

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create new user account |
| `POST` | `/api/auth/login` | No | Authenticate and receive tokens |
| `POST` | `/api/auth/refresh` | Refresh token | Refresh access token |
| `POST` | `/api/auth/logout` | Bearer token | Revoke tokens |
| `GET` | `/.well-known/jwks.json` | No | Public key set for JWT verification |
| `GET` | `/health/live` | No | Liveness probe |
| `GET` | `/health/ready` | No | Readiness probe |

**Database Tables**:

```sql
-- users
CREATE TABLE users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username      VARCHAR(50) UNIQUE NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(72) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- refresh_tokens
CREATE TABLE refresh_tokens (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

### Scores Service

| Attribute | Value |
|---|---|
| **Service Name** | `scores-service` |
| **Version** | `1.x` |
| **Port** | `8081` |
| **Protocol** | REST (HTTP/HTTPS) |
| **Database** | PostgreSQL (score records) |
| **Message Broker** | RabbitMQ (publishes score events) |
| **Events Published** | `com.example.game.score.submitted` |
| **Events Consumed** | None |
| **Health Endpoint** | `GET /health/ready` |

**REST Endpoints**:

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/scores` | Bearer token | Submit a new score |
| `GET` | `/api/scores` | Bearer token | List authenticated player's scores |
| `GET` | `/api/scores/{playerId}` | Bearer token | Get scores for specific player |
| `GET` | `/api/scores/{scoreId}` | Bearer token | Get single score record |
| `GET` | `/health/live` | No | Liveness probe |
| `GET` | `/health/ready` | No | Readiness probe |

**Score Record Schema**:

```json
{
  "id":          "string (UUID)",
  "playerId":    "string (UUID)",
  "score":       "integer",
  "boardSize":   "integer (default: 4)",
  "duration_s":  "integer",
  "gameId":      "string (UUID)",
  "recordedAt":  "string (ISO 8601)"
}
```

### Leaderboard Service

| Attribute | Value |
|---|---|
| **Service Name** | `leaderboard-service` |
| **Version** | `1.x` |
| **Port** | `8082` |
| **Protocol** | REST (HTTP/HTTPS) |
| **Database** | PostgreSQL (aggregated leaderboards) |
| **Cache** | Redis (sorted sets for rankings) |
| **Message Broker** | RabbitMQ (consumes score events) |
| **Events Published** | `com.example.game.leaderboard.updated` |
| **Events Consumed** | `com.example.game.score.submitted` |
| **Health Endpoint** | `GET /health/ready` |

**REST Endpoints**:

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/leaderboard` | No | Default leaderboard (top 10) |
| `GET` | `/api/leaderboard/{boardId}` | No | Specific leaderboard by ID |
| `GET` | `/api/leaderboard/{boardId}/player/{playerId}` | Bearer token | Player's rank in specific board |
| `GET` | `/health/live` | No | Liveness probe |
| `GET` | `/health/ready` | No | Readiness probe |

**Redis Data Structure**:

```
Key:   leaderboard:{boardId}
Type:  Sorted Set (ZSET)
Score: game score (integer)
Member: player_id:username
TTL:   60 seconds

Commands:
  ZADD leaderboard:global 2048 "abc123:playerName"
  ZREVRANGE leaderboard:global 0 9 WITHSCORES   # top 10
  ZREVRANK leaderboard:global "abc123:playerName" # player rank (0-indexed)
```

### Game State Service

| Attribute | Value |
|---|---|
| **Service Name** | `game-state-service` |
| **Version** | `1.x` |
| **Port** | `8083` |
| **Protocols** | REST (HTTP/HTTPS), WebSocket (WSS) |
| **Cache** | Redis (active game states) |
| **Message Broker** | RabbitMQ (publishes state/completion events) |
| **Events Published** | `com.example.game.state.saved`, `com.example.game.state.completed` |
| **Events Consumed** | None |
| **Health Endpoint** | `GET /health/ready` |

**REST Endpoints**:

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/game` | Bearer token | Start new game session |
| `GET` | `/api/game/{gameId}` | Bearer token | Get game state |
| `PUT` | `/api/game/{gameId}` | Bearer token | Update game state (move) |
| `DELETE` | `/api/game/{gameId}` | Bearer token | Abandon game session |
| `GET` | `/health/live` | No | Liveness probe |
| `GET` | `/health/ready` | No | Readiness probe |

**WebSocket Messages**:

```json
// Client → Server: GAME_MOVE
{
  "type": "GAME_MOVE",
  "correlationId": "uuid",
  "payload": {
    "gameId":    "uuid",
    "direction": "UP | DOWN | LEFT | RIGHT"
  }
}

// Server → Client: STATE_UPDATE
{
  "type": "STATE_UPDATE",
  "correlationId": "uuid",
  "payload": {
    "gameId": "uuid",
    "board":  [[0,2,4,0],[0,0,0,2],[0,0,0,0],[0,0,0,0]],
    "score":  42,
    "moves":  7,
    "status": "IN_PROGRESS | GAME_OVER | WON"
  }
}

// Server → Client: SCORE_UPDATE
{
  "type": "SCORE_UPDATE",
  "payload": {
    "gameId":   "uuid",
    "score":    2048,
    "maxTile":  2048
  }
}
```

**Game State Redis Schema**:

```
Key:   game:{gameId}
Type:  Hash
TTL:   86400 seconds (24 hours)
Fields:
  playerId   - string
  board      - JSON string (4x4 integer array)
  score      - integer
  moves      - integer
  status     - IN_PROGRESS | GAME_OVER | WON
  createdAt  - ISO 8601 timestamp
  updatedAt  - ISO 8601 timestamp
```

### Service Dependency Graph

```
Browser / Client
       │
       ▼
  API Gateway (:443)
       │
   ┌───┼───────────────┬──────────────────┐
   ▼   ▼               ▼                  ▼
Auth  Scores       Leaderboard       Game State
:8080  :8081           :8082              :8083
   │   │    └──events──▶│               │
   ▼   ▼               ▼               ▼
 PostgreSQL         PostgreSQL        Redis
 Redis              Redis             RabbitMQ
                    RabbitMQ
```

---

## Cross-References

- Understand the concepts: [Microservices Architecture Explanation](../explanation/microservices-architecture.md)
- For API design: [API Endpoints Reference](../reference/api-endpoints.md)
