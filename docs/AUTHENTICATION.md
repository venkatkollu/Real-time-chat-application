# Authentication Guide

## Overview

The application uses **stateless JWT authentication**. No server-side sessions are maintained -- the JWT token itself contains all the information needed to identify the user.

## How It Works

### Registration Flow

1. Client sends `POST /api/auth/register` with username, password, and optional email
2. `AuthService.register()` validates uniqueness of username and email
3. Password is hashed using **BCrypt** (adaptive hash function with salt)
4. User entity is saved to PostgreSQL
5. `JwtTokenProvider.generateToken()` creates a JWT with:
   - **Subject**: userId
   - **Claim**: username
   - **Issued at**: current timestamp
   - **Expiration**: 24 hours from now
6. Token + user profile returned to client

### Login Flow

1. Client sends `POST /api/auth/login` with username and password
2. `AuthService.login()` looks up user by username
3. `BCryptPasswordEncoder.matches()` compares plain password against stored hash
4. If valid, a new JWT is generated and returned

### Request Authentication

Every request (except `/api/auth/**` and `/ws/**`) is intercepted by `JwtAuthenticationFilter`:

1. Filter extracts the `Authorization: Bearer <token>` header
2. `JwtTokenProvider.validateToken()` verifies:
   - Signature matches the secret key
   - Token has not expired
   - Token structure is valid
3. If valid, userId and username are extracted from the token
4. A `UserPrincipal` object is created and set in Spring's `SecurityContext`
5. Controllers access the authenticated user via `@AuthenticationPrincipal`

### WebSocket Authentication

STOMP WebSocket connections are authenticated differently from HTTP:

1. Client sends `CONNECT` frame with `Authorization` header
2. `WebSocketAuthInterceptor.preSend()` intercepts the CONNECT command
3. Same JWT validation logic is applied
4. If valid, a `UsernamePasswordAuthenticationToken` is set as the STOMP session's `user`
5. All subsequent STOMP frames on that session are authenticated

## Key Components

### JwtTokenProvider

```
Location: security/JwtTokenProvider.java

Responsibilities:
- generateToken(userId, username) -> JWT string
- getUserIdFromToken(token) -> Long
- getUsernameFromToken(token) -> String
- validateToken(token) -> boolean

Token structure:
  Header:  { "alg": "HS256" }
  Payload: { "sub": "1", "username": "john", "iat": ..., "exp": ... }
  Signature: HMAC-SHA256(header + payload, secretKey)
```

### JwtAuthenticationFilter

```
Location: security/JwtAuthenticationFilter.java

Extends: OncePerRequestFilter (runs once per HTTP request)

Flow:
  Request → Extract "Bearer" token → Validate → Set SecurityContext → Continue
```

### SecurityConfig

```
Location: config/SecurityConfig.java

Configures:
- CORS (allowed origins for frontend)
- CSRF disabled (not needed for stateless JWT)
- Session creation policy: STATELESS
- Public endpoints: /api/auth/**, /ws/**
- All other endpoints: authenticated
- JWT filter added before UsernamePasswordAuthenticationFilter
```

### UserPrincipal

```
Location: security/UserPrincipal.java

A simple POJO implementing java.security.Principal.
Contains: userId (Long) and username (String)
Used by controllers via @AuthenticationPrincipal annotation.
```

## Security Decisions

| Decision | Reasoning |
|----------|-----------|
| JWT over sessions | Stateless = easier horizontal scaling. No session store needed. |
| BCrypt for passwords | Adaptive hash: automatically slow, includes salt, resistant to rainbow tables |
| 24-hour token expiry | Balance between security and user convenience |
| Token in Authorization header | Standard approach, works for both HTTP and WebSocket |
| CSRF disabled | Not vulnerable because we use Bearer tokens, not cookies |
| CORS configured | Only allows requests from known frontend origins |
