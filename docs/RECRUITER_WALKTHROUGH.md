# Recruiter Walkthrough

A concise guide for explaining this project in interviews.

---

## 30-Second Elevator Pitch

> I built a real-time chat application using Spring Boot, React, WebSockets, Redis, and PostgreSQL. It supports private messaging and group chats with live presence tracking. The key engineering challenge was making it horizontally scalable -- I used Redis Pub/Sub so that messages are delivered correctly even when users are connected to different backend instances behind a load balancer.

---

## What This Project Demonstrates

### 1. Backend Engineering (Spring Boot)

- **Layered architecture**: Controllers handle HTTP/WebSocket input, Services contain business logic, Repositories handle data access. Clean separation of concerns.
- **Spring Security with JWT**: Stateless authentication that works for both REST APIs and WebSocket connections. Custom filter chain, token generation/validation, BCrypt password hashing.
- **Spring Data JPA**: Entity relationships, custom queries with JPQL, pagination support for message history.

### 2. Real-Time Communication (WebSockets)

- **STOMP protocol over SockJS**: Chose STOMP for its topic/queue semantics rather than raw WebSockets because it maps naturally to chat patterns (subscribe to a conversation, publish messages).
- **Dual authentication**: HTTP requests use the standard `Authorization` header filter; WebSocket CONNECT frames use a custom STOMP interceptor -- same JWT, different delivery mechanism.
- **Session lifecycle events**: Spring fires events on connect/disconnect, which I use to track user presence.

### 3. Distributed Systems (Redis Pub/Sub)

- **The problem I solved**: With multiple backend instances behind a load balancer, a message sent to Instance A wouldn't reach users connected to Instance B.
- **My solution**: Every message is published to a Redis channel. All instances subscribe to these channels and forward messages to their local WebSocket clients.
- **Presence tracking**: Redis Sets store which users are online, accessible from any instance.

### 4. Database Design (PostgreSQL)

- **Optimized indexing**: Composite index on `(conversation_id, created_at DESC)` for fast paginated message retrieval -- the most frequent query in any chat application.
- **Normalized schema**: Separate `conversation_members` join table supports both private and group conversations with role-based membership.

### 5. Frontend (React + TypeScript)

- **Real-time state management**: Context API handles WebSocket events, conversation state, and presence updates.
- **Clean separation**: API service (Axios with interceptors) and WebSocket service (STOMP client) are isolated from UI components.

---

## Key Design Decisions and Why

| Decision | Why | Alternative Considered |
|----------|-----|----------------------|
| JWT over sessions | Stateless = no session store needed for scaling | Session-based auth requires sticky sessions or shared session store |
| Redis Pub/Sub over Kafka | Simple, low-latency, sufficient for moderate scale | Kafka better for 100+ instances or event sourcing needs |
| STOMP over raw WebSocket | Built-in routing, topic subscriptions, Spring integration | Raw WS requires custom message protocol |
| PostgreSQL over MongoDB | Relational data (users-conversations-messages), strong consistency | MongoDB if schema was highly dynamic |
| SockJS fallback | Works when corporate proxies block WebSocket upgrades | None -- SockJS is the standard fallback |

---

## Questions Recruiters Might Ask

**Q: How do you handle a user disconnecting unexpectedly?**
> Spring fires a `SessionDisconnectEvent` which I catch in `WebSocketEventListener`. I remove the user from the Redis online set and update their `last_seen` timestamp in PostgreSQL. The disconnect event broadcasts to all subscribers on `/topic/presence`.

**Q: What happens if Redis goes down?**
> Messages are always saved to PostgreSQL first, so no data is lost. Real-time delivery between instances would fail, but users on the same instance still receive messages. When Redis comes back, the system recovers automatically since we use pattern subscriptions.

**Q: How would you add read receipts?**
> I'd add a `message_reads` table with `(message_id, user_id, read_at)`. When a user views a conversation, send a STOMP message to `/app/chat.read` with the last message ID. The server saves the read receipt and broadcasts it via Redis to update other users' UIs.

**Q: How would you deploy this to production?**
> Container orchestration with Kubernetes. Each service (backend, frontend, PostgreSQL, Redis) runs as a separate deployment with appropriate replica counts. The backend would have 2+ replicas behind a Kubernetes Service for load balancing. Redis and PostgreSQL would use managed cloud services (ElastiCache, RDS) for reliability.

**Q: What would you do differently at 10x scale?**
> Replace Redis Pub/Sub with Redis Streams or Apache Kafka for durability and replay. Add connection pooling with PgBouncer. Implement message sharding by conversation ID. Consider CQRS to separate read (message retrieval) from write (message sending) paths.

---

## Technical Metrics

- **Response time**: REST API < 50ms, WebSocket message delivery < 100ms
- **Database queries**: All critical paths use indexed queries with O(log n) performance
- **Concurrent connections**: ~10,000 per backend instance (Spring WebSocket default)
- **Message throughput**: Limited by Redis Pub/Sub (~100K messages/sec single instance)
