# Database Design

## Overview

The application uses PostgreSQL 16 with four core tables designed for efficient conversation retrieval and message pagination.

## Entity Relationship

```
users 1──────┤ conversation_members ├──────1 conversations
  │                                              │
  │                                              │
  └──────────── messages ────────────────────────┘
```

- A **User** can be a member of many **Conversations** (via `conversation_members`)
- A **Conversation** has many **Members** and many **Messages**
- A **Message** belongs to one **Conversation** and one **Sender** (User)

## Tables

### users

| Column | Type | Constraints | Purpose |
|--------|------|-------------|---------|
| id | BIGINT | PK, auto-increment | Unique identifier |
| username | VARCHAR(50) | UNIQUE, NOT NULL | Login identifier |
| email | VARCHAR(100) | UNIQUE, NOT NULL | Contact email |
| password_hash | VARCHAR(255) | NOT NULL | BCrypt-hashed password |
| display_name | VARCHAR(100) | | Shown in chat UI |
| avatar_url | VARCHAR(255) | | Profile picture URL |
| status | VARCHAR(20) | DEFAULT 'OFFLINE' | ONLINE/OFFLINE/AWAY |
| last_seen | TIMESTAMP | | Last disconnect time |
| created_at | TIMESTAMP | NOT NULL | Account creation time |

### conversations

| Column | Type | Constraints | Purpose |
|--------|------|-------------|---------|
| id | BIGINT | PK, auto-increment | Unique identifier |
| type | VARCHAR(10) | NOT NULL | PRIVATE or GROUP |
| name | VARCHAR(100) | | Group name (null for PRIVATE) |
| created_by | BIGINT | FK -> users.id | Creator reference |
| created_at | TIMESTAMP | NOT NULL | Creation time |

### conversation_members

| Column | Type | Constraints | Purpose |
|--------|------|-------------|---------|
| id | BIGINT | PK, auto-increment | Unique identifier |
| conversation_id | BIGINT | FK -> conversations.id, NOT NULL | Which conversation |
| user_id | BIGINT | FK -> users.id, NOT NULL | Which user |
| role | VARCHAR(10) | NOT NULL, DEFAULT 'MEMBER' | ADMIN or MEMBER |
| joined_at | TIMESTAMP | NOT NULL | When they joined |

**Unique constraint:** `(conversation_id, user_id)` -- prevents duplicate membership.

### messages

| Column | Type | Constraints | Purpose |
|--------|------|-------------|---------|
| id | BIGINT | PK, auto-increment | Unique identifier |
| conversation_id | BIGINT | FK -> conversations.id, NOT NULL | Target conversation |
| sender_id | BIGINT | FK -> users.id, NOT NULL | Who sent it |
| content | TEXT | NOT NULL | Message body |
| type | VARCHAR(10) | NOT NULL, DEFAULT 'TEXT' | TEXT/IMAGE/SYSTEM |
| created_at | TIMESTAMP | NOT NULL | When it was sent |

## Indexing Strategy

### Why indexes matter

Without indexes, fetching the last 50 messages for a conversation would require a full table scan -- O(n) over potentially millions of rows. With proper indexes, this becomes an O(log n) B-tree lookup.

### Indexes

| Index Name | Table | Columns | Purpose |
|-----------|-------|---------|---------|
| `idx_users_username` | users | username (UNIQUE) | Login lookup |
| `idx_users_email` | users | email (UNIQUE) | Registration duplicate check |
| `idx_messages_conversation_created` | messages | conversation_id, created_at DESC | Paginated message loading -- the most critical index |
| `idx_conv_members_user` | conversation_members | user_id | "Show me my conversations" |
| `idx_conv_members_conv` | conversation_members | conversation_id | "Show me who's in this conversation" |

### Query patterns the indexes support

**Load recent messages (most common query):**
```sql
SELECT * FROM messages
WHERE conversation_id = ?
ORDER BY created_at DESC
LIMIT 50 OFFSET 0;
-- Uses: idx_messages_conversation_created (composite index, seek + scan)
```

**List user's conversations:**
```sql
SELECT c.* FROM conversations c
JOIN conversation_members cm ON cm.conversation_id = c.id
WHERE cm.user_id = ?
ORDER BY c.created_at DESC;
-- Uses: idx_conv_members_user (to find rows), then joins conversations by PK
```

**Find existing private conversation between two users:**
```sql
SELECT c.* FROM conversations c
JOIN conversation_members m1 ON m1.conversation_id = c.id
JOIN conversation_members m2 ON m2.conversation_id = c.id
WHERE c.type = 'PRIVATE' AND m1.user_id = ? AND m2.user_id = ?;
-- Uses: idx_conv_members_user for both joins
```

## Design Decisions

1. **LAZY fetch types on all relationships** -- JPA only loads related entities when explicitly accessed, preventing N+1 queries and reducing memory usage.

2. **Composite index on `(conversation_id, created_at DESC)`** -- This is a covering index for the most frequent query: "get latest messages in a conversation." PostgreSQL can satisfy the query entirely from the index without touching the table (index-only scan) for simple selects.

3. **Separate `conversation_members` join table** -- Instead of embedding members in the conversation, a normalized join table allows efficient membership queries in both directions and supports roles (ADMIN/MEMBER).

4. **`ddl-auto: update` for development** -- Hibernate auto-generates and updates the schema. In production, you'd switch to Flyway or Liquibase for versioned migrations.
