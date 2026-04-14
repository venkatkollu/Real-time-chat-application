# WebSocket & Real-Time Messaging Guide

## Overview

The application uses **WebSocket** for bidirectional real-time communication between clients and the server. On top of raw WebSockets, we use the **STOMP** (Simple Text Oriented Messaging Protocol) sub-protocol, which adds message routing semantics.

## Why STOMP over WebSocket?

Raw WebSockets give you a pipe -- you send bytes, you receive bytes. You'd need to build your own protocol for:
- Routing messages to different handlers
- Subscribing to topics
- Request/reply patterns

STOMP provides all of this out of the box, and Spring has first-class support via `@MessageMapping` (similar to `@RequestMapping` for REST).

## Connection Flow

```
1. Client creates SockJS connection to /ws
2. SockJS upgrades to WebSocket (or falls back to HTTP long-polling)
3. Client sends STOMP CONNECT frame with JWT in headers
4. WebSocketAuthInterceptor validates the JWT
5. If valid: connection accepted, user is authenticated
6. If invalid: connection rejected with error
7. Client subscribes to relevant topics
8. Bidirectional messaging begins
```

## STOMP Concepts

### Destinations

Destinations are like URLs for messages:

- **`/app/...`** -- Application destinations. Messages sent here are routed to `@MessageMapping` methods in controllers.
- **`/topic/...`** -- Broadcast destinations. Messages sent here go to all subscribers.
- **`/queue/...`** -- Point-to-point destinations. Used with `/user` prefix for private messages.

### Our Destinations

| Type | Destination | Purpose |
|------|-------------|---------|
| SEND | `/app/chat.send` | Client sends a new chat message |
| SEND | `/app/chat.typing` | Client sends typing indicator |
| SUBSCRIBE | `/topic/conversation.{id}` | Receive messages for a conversation |
| SUBSCRIBE | `/topic/conversation.{id}.typing` | Receive typing notifications |
| SUBSCRIBE | `/topic/presence` | Receive user online/offline events |

## Message Flow: End to End

### Sending a Message

```
Client A (sender)                Spring Boot                    Client B (receiver)
     │                               │                               │
     │─ STOMP SEND ─────────────────>│                               │
     │  /app/chat.send               │                               │
     │  { conversationId: 1,         │                               │
     │    content: "Hello!" }        │                               │
     │                               │── Save to PostgreSQL          │
     │                               │── Publish to Redis            │
     │                               │   channel: chat:1             │
     │                               │                               │
     │                               │<─ Redis delivers to           │
     │                               │   all backend instances       │
     │                               │                               │
     │<─ STOMP MESSAGE ─────────────│── STOMP MESSAGE ──────────────>│
     │  /topic/conversation.1        │  /topic/conversation.1        │
     │  { id: 42, sender: ...,      │  { id: 42, sender: ...,      │
     │    content: "Hello!" }        │    content: "Hello!" }        │
```

### Typing Indicator

Typing indicators are ephemeral -- they are NOT saved to the database and NOT published to Redis. They only go to clients currently connected to the same backend instance subscribed to that conversation's typing topic.

## Configuration Deep Dive

### WebSocketConfig.java

```java
@Override
public void configureMessageBroker(MessageBrokerRegistry registry) {
    registry.enableSimpleBroker("/topic", "/queue");  // In-memory broker for subscriptions
    registry.setApplicationDestinationPrefixes("/app"); // Routes /app/* to @MessageMapping
    registry.setUserDestinationPrefix("/user");         // Enables /user/queue/* for private msgs
}

@Override
public void registerStompEndpoints(StompEndpointRegistry registry) {
    registry.addEndpoint("/ws")                        // WebSocket endpoint URL
            .setAllowedOrigins(...)                     // CORS for WebSocket
            .withSockJS();                              // Enable SockJS fallback
}
```

### WebSocketAuthInterceptor.java

Intercepts every STOMP frame before it reaches handlers:
- On CONNECT: validates JWT, sets authenticated user
- On other frames: passes through (already authenticated via session)

### WebSocketEventListener.java

Listens for Spring's WebSocket session lifecycle events:
- `SessionConnectedEvent` -- user connected, update presence to ONLINE
- `SessionDisconnectEvent` -- user disconnected, update presence to OFFLINE

## Client-Side Integration

The React frontend uses `@stomp/stompjs` with SockJS:

```typescript
const client = new Client({
  webSocketFactory: () => new SockJS('/ws'),
  connectHeaders: { Authorization: `Bearer ${token}` },
  onConnect: () => {
    // Subscribe to topics
    client.subscribe('/topic/conversation.1', (message) => {
      const msg = JSON.parse(message.body);
      // Update UI
    });
  },
});
client.activate();
```

## What I Learned

- STOMP provides routing semantics that raw WebSockets lack
- SockJS fallback ensures the app works even when WebSocket is blocked
- Spring's `@MessageMapping` makes handling WebSocket messages as clean as REST endpoints
- The interceptor pattern for WebSocket auth mirrors the filter pattern for HTTP auth
- Session lifecycle events are the key to implementing presence tracking
