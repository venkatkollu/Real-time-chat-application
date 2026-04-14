# API Reference

## Base URL

- Development: `http://localhost:8080/api`
- Production (via nginx): `http://localhost/api`

## Authentication

All endpoints except `/api/auth/**` require a JWT token in the `Authorization` header:

```
Authorization: Bearer <jwt-token>
```

---

## Auth Endpoints

### POST /api/auth/register

Create a new user account and receive a JWT token.

**Request:**
```json
{
  "username": "john",
  "password": "secret123",
  "email": "john@example.com",
  "displayName": "John Doe"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1...",
  "tokenType": "Bearer",
  "user": {
    "id": 1,
    "username": "john",
    "email": "john@example.com",
    "displayName": "John Doe",
    "status": "OFFLINE",
    "createdAt": "2026-03-23T10:00:00Z"
  }
}
```

### POST /api/auth/login

Authenticate and receive a JWT token.

**Request:**
```json
{
  "username": "john",
  "password": "secret123"
}
```

**Response (200):** Same format as register.

---

## User Endpoints

### GET /api/users/me

Get the authenticated user's profile.

**Response (200):**
```json
{
  "id": 1,
  "username": "john",
  "email": "john@example.com",
  "displayName": "John Doe",
  "status": "ONLINE",
  "lastSeen": "2026-03-23T10:30:00Z",
  "createdAt": "2026-03-23T10:00:00Z"
}
```

### GET /api/users/search?q={query}

Search users by username (case-insensitive partial match).

**Response (200):**
```json
[
  {
    "id": 2,
    "username": "jane",
    "displayName": "Jane Smith",
    "status": "ONLINE"
  }
]
```

---

## Conversation Endpoints

### POST /api/conversations

Create a new conversation.

**Request (Private Chat):**
```json
{
  "type": "PRIVATE",
  "memberIds": [2]
}
```

**Request (Group Chat):**
```json
{
  "type": "GROUP",
  "name": "Project Team",
  "memberIds": [2, 3, 4]
}
```

**Response (200):**
```json
{
  "id": 1,
  "type": "GROUP",
  "name": "Project Team",
  "createdBy": { "id": 1, "username": "john" },
  "members": [
    { "id": 1, "username": "john" },
    { "id": 2, "username": "jane" }
  ],
  "createdAt": "2026-03-23T10:00:00Z"
}
```

### GET /api/conversations

List all conversations for the authenticated user.

### GET /api/conversations/{id}

Get a specific conversation.

### GET /api/conversations/{id}/messages?page=0&size=50

Get paginated messages for a conversation (newest first).

**Response (200):**
```json
{
  "content": [
    {
      "id": 42,
      "conversationId": 1,
      "sender": { "id": 1, "username": "john", "displayName": "John" },
      "content": "Hello!",
      "type": "TEXT",
      "createdAt": "2026-03-23T10:15:00Z"
    }
  ],
  "totalElements": 150,
  "totalPages": 3,
  "number": 0,
  "size": 50,
  "last": false
}
```

### POST /api/conversations/{id}/members

Add a member to a group conversation.

**Request:**
```json
{
  "userId": 5
}
```

### GET /api/conversations/{id}/members

List all members of a conversation.

---

## WebSocket Endpoints

### Connection

Connect via SockJS:
```
ws://localhost:8080/ws
```

STOMP CONNECT frame must include:
```
Authorization: Bearer <jwt-token>
```

### Send Destinations

| Destination | Payload | Description |
|-------------|---------|-------------|
| `/app/chat.send` | `{ "conversationId": 1, "content": "Hello" }` | Send a message |
| `/app/chat.typing` | `{ "conversationId": 1, "typing": true }` | Typing indicator |

### Subscribe Destinations

| Destination | Payload | Description |
|-------------|---------|-------------|
| `/topic/conversation.{id}` | `MessageDto` | New messages in conversation |
| `/topic/conversation.{id}.typing` | `TypingNotification` | Typing indicators |
| `/topic/presence` | `PresenceEvent` | User online/offline events |

---

## Error Responses

All errors follow this format:

```json
{
  "timestamp": "2026-03-23T10:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Username already taken"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Missing or invalid JWT token |
| 404 | Resource not found |
| 500 | Internal server error |
