# Scaling with Redis Pub/Sub

## The Problem

Consider a single backend instance:

```
Client A ──> Backend Instance 1 ──> Client B
                    │
                PostgreSQL
```

This works fine. Client A sends a message, the backend saves it and forwards it to Client B via WebSocket. Both clients are connected to the same server.

Now imagine you need to handle more users, so you add a second backend instance behind a load balancer:

```
Client A ──> Backend Instance 1
                    │
                Load Balancer
                    │
Client B ──> Backend Instance 2
```

**Problem:** Client A sends a message on Instance 1, but Client B is connected to Instance 2. Instance 2 has no knowledge of the message, so **Client B never receives it**.

## The Solution: Redis Pub/Sub

Redis Pub/Sub acts as a central message bus between all backend instances:

```
Client A ──> Instance 1 ──> Redis Pub/Sub ──> Instance 1 ──> Client A
                                    │
                                    └────────> Instance 2 ──> Client B
```

Every backend instance:
1. **Publishes** every new message to a Redis channel (`chat:{conversationId}`)
2. **Subscribes** to all active conversation channels
3. When a message arrives via Redis, forwards it to locally connected WebSocket clients

This means **it doesn't matter which instance a user is connected to** -- they'll always receive messages.

## How It Works in Code

### Publishing (RedisMessagePublisher.java)

When a message is saved to PostgreSQL, it's also published to Redis:

```java
public void publishMessage(MessageDto message) {
    String json = objectMapper.writeValueAsString(message);
    String channel = "chat:" + message.getConversationId();
    redisTemplate.convertAndSend(channel, json);
}
```

### Subscribing (RedisMessageSubscriber.java)

Every backend instance listens for messages on Redis:

```java
@Override
public void onMessage(Message message, byte[] pattern) {
    MessageDto messageDto = objectMapper.readValue(message.getBody(), MessageDto.class);
    String destination = "/topic/conversation." + messageDto.getConversationId();
    messagingTemplate.convertAndSend(destination, messageDto);
}
```

### Configuration (RedisConfig.java)

The listener container subscribes to all `chat:*` channels using a pattern subscription:

```java
container.addMessageListener(chatMessageListener, new PatternTopic("chat:*"));
```

## User Presence with Redis Sets

Presence tracking also needs to work across instances. We use a Redis Set:

- On connect: `SADD online_users {userId}`
- On disconnect: `SREM online_users {userId}`
- To check: `SISMEMBER online_users {userId}`
- To list all: `SMEMBERS online_users`

Since Redis is shared, all instances see the same set of online users.

## Scaling Characteristics

| Aspect | Single Instance | Multiple Instances with Redis |
|--------|----------------|-------------------------------|
| Message delivery | Direct via in-memory broker | Via Redis Pub/Sub to all instances |
| Presence tracking | In-memory set | Redis Set (shared) |
| Max connections | ~10K per instance | ~10K * N instances |
| Failure impact | Total outage | Other instances continue serving |
| Deployment | Simple | Requires load balancer + Redis |

## What Redis Pub/Sub is NOT

- **Not a message queue** -- messages are fire-and-forget. If no subscriber is listening, the message is lost. (Our messages are safe because they're persisted in PostgreSQL first.)
- **Not durable** -- unlike Kafka or RabbitMQ, Redis Pub/Sub doesn't store messages. This is fine for our use case because PostgreSQL is our source of truth.
- **Not guaranteed delivery** -- if an instance is down during publish, it misses the message. Users will still see it when they load history from PostgreSQL.

## When to Consider Alternatives

As the application grows beyond Redis Pub/Sub's capabilities:

| Scale | Solution |
|-------|----------|
| 1-10 instances | Redis Pub/Sub (current) |
| 10-100 instances | Redis Streams or Apache Kafka |
| 100+ instances | Apache Kafka with partitioned topics |

## What I Learned

- Horizontal scaling requires explicit inter-instance communication
- Redis Pub/Sub is the simplest broadcast mechanism for moderate scale
- Separating persistence (PostgreSQL) from broadcast (Redis) gives resilience
- Pattern subscriptions (`chat:*`) allow dynamic channel management
