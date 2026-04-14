# Architecture Overview

## System Architecture

```
                    ┌─────────────────────────────────────────┐
                    │            React Frontend                │
                    │  ┌──────────┐    ┌──────────────────┐   │
                    │  │  Axios   │    │  STOMP/SockJS    │   │
                    │  │  (REST)  │    │  (WebSocket)     │   │
                    │  └────┬─────┘    └────────┬─────────┘   │
                    └───────┼───────────────────┼─────────────┘
                            │                   │
                    ┌───────▼───────────────────▼─────────────┐
                    │          Spring Boot Backend             │
                    │                                          │
                    │  ┌────────────┐  ┌──────────────────┐   │
                    │  │ REST API   │  │ WebSocket STOMP   │   │
                    │  │ Controllers│  │ Message Broker    │   │
                    │  └─────┬──────┘  └────────┬─────────┘   │
                    │        │                  │              │
                    │  ┌─────▼──────────────────▼─────────┐   │
                    │  │     Spring Security (JWT)         │   │
                    │  └─────┬────────────────────────────┘   │
                    │        │                                 │
                    │  ┌─────▼──────────────────┐             │
                    │  │     Service Layer       │             │
                    │  └──┬──────────────────┬──┘             │
                    │     │                  │                 │
                    └─────┼──────────────────┼────────────────┘
                          │                  │
                 ┌────────▼──────┐  ┌───────▼────────┐
                 │  PostgreSQL   │  │     Redis       │
                 │  (Messages,   │  │  (Pub/Sub,      │
                 │   Users,      │  │   Presence,     │
                 │   Convos)     │  │   Scaling)      │
                 └───────────────┘  └────────────────┘
```

## Why Each Technology Was Chosen

### Spring Boot
- Mature framework with excellent WebSocket support via STOMP
- Spring Security integrates seamlessly for JWT authentication
- Spring Data JPA eliminates boilerplate database code
- Spring Data Redis provides simple Pub/Sub abstractions

### WebSocket with STOMP Protocol
- STOMP provides a message-oriented protocol on top of raw WebSockets
- Built-in topic/queue semantics match chat patterns perfectly
- SockJS fallback ensures compatibility with older browsers
- Spring's `@MessageMapping` mirrors the familiar `@RequestMapping` pattern

### Redis Pub/Sub
- Lightweight message broker that enables horizontal scaling
- When multiple backend instances run behind a load balancer, Redis ensures all instances receive every message
- Also used for user presence tracking via Redis Sets

### PostgreSQL
- Reliable ACID-compliant storage for message persistence
- Supports complex queries needed for conversation retrieval
- Excellent indexing capabilities for fast paginated queries

### React with TypeScript
- Component-based architecture matches the chat UI structure
- TypeScript catches bugs at compile time
- Context API provides lightweight state management sufficient for this scope

## Data Flow

### Sending a Message

1. User types a message and presses Enter
2. React client sends STOMP frame to `/app/chat.send`
3. Spring's `ChatWebSocketController.sendMessage()` is invoked
4. Message is saved to PostgreSQL via `MessageService`
5. Message is published to Redis channel `chat:{conversationId}`
6. Redis broadcasts to ALL subscribed backend instances
7. Each instance's `RedisMessageSubscriber` receives the message
8. Message is forwarded to WebSocket subscribers on `/topic/conversation.{id}`
9. All connected clients in that conversation receive the message in real-time

### Authentication

1. User submits credentials to `POST /api/auth/login`
2. Backend validates against BCrypt-hashed password in PostgreSQL
3. JWT token is generated with userId as subject and 24-hour expiry
4. Token is returned to client and stored in localStorage
5. All subsequent HTTP requests include `Authorization: Bearer <token>` header
6. WebSocket CONNECT frames include the same token for authentication

## Layer Responsibilities

| Layer | Responsibility |
|-------|---------------|
| `controller/` | HTTP request handling, input validation, response mapping |
| `service/` | Business logic, transaction management, cross-cutting concerns |
| `repository/` | Database access via Spring Data JPA |
| `security/` | JWT generation/validation, request authentication |
| `config/` | Bean configuration for Security, WebSocket, Redis |
| `websocket/` | STOMP interceptors and session lifecycle events |
| `dto/` | Data shapes for API requests/responses (decoupled from entities) |
| `model/` | JPA entities mapped to database tables |
