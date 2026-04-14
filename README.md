# Real-Time Chat Application

A full-stack real-time messaging platform built with **Spring Boot**, **WebSockets (STOMP)**, **Redis Pub/Sub**, **React**, and **PostgreSQL**.

## Tech Stack

| Layer        | Technology                              |
| ------------ | --------------------------------------- |
| Frontend     | React 19, TypeScript, Tailwind CSS, Vite |
| Backend      | Spring Boot 3.4, Spring Security, Spring Data JPA |
| Real-time    | WebSocket (STOMP over SockJS)           |
| Messaging    | Redis 7 Pub/Sub                         |
| Database     | PostgreSQL 16                           |
| Auth         | JWT (stateless, BCrypt hashing)         |
| DevOps       | Docker Compose                          |

## Features

- **1-on-1 Private Messaging** -- Real-time direct messages between users
- **Group Chat** -- Create groups, add members, group conversations
- **JWT Authentication** -- Stateless auth with register/login
- **User Presence** -- Live online/offline status via Redis Sets + WebSocket events
- **Persistent History** -- Paginated message retrieval with optimized DB indexes
- **Horizontal Scalability** -- Redis Pub/Sub ensures messages reach all server instances
- **Typing Indicators** -- Real-time "user is typing" notifications
- **Modern UI** -- Dark theme, responsive layout, smooth scrolling

## Quick Start

### Prerequisites

- Docker and Docker Compose

### Run the entire stack

```bash
docker compose up --build
```

This starts all four services:
- **PostgreSQL** on port 5432
- **Redis** on port 6379
- **Backend** on port 8080
- **Frontend** on port 80

Open **http://localhost** in your browser.

### Development Mode

1. Start infrastructure:
   ```bash
   docker compose up postgres redis
   ```

2. Start the backend:
   ```bash
   cd backend
   mvn spring-boot:run
   ```

3. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open **http://localhost:5173**

## Project Structure

```
├── docker-compose.yml          # Orchestrates all services
├── backend/                    # Spring Boot application
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/chatapp/
│       ├── config/             # Security, WebSocket, Redis configuration
│       ├── controller/         # REST + WebSocket controllers
│       ├── model/              # JPA entities
│       ├── dto/                # Data transfer objects
│       ├── repository/         # Spring Data JPA repositories
│       ├── service/            # Business logic
│       ├── security/           # JWT token provider + filter
│       └── websocket/          # WebSocket interceptors + event listeners
├── frontend/                   # React application
│   ├── package.json
│   ├── Dockerfile
│   ├── nginx.conf              # Proxy config for production
│   └── src/
│       ├── components/         # Reusable UI components
│       ├── pages/              # Login, Register, Chat pages
│       ├── services/           # API client + WebSocket service
│       ├── context/            # React context providers
│       └── types/              # TypeScript type definitions
└── docs/                       # Technical documentation
```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Authentication Guide](docs/AUTHENTICATION.md)
- [WebSocket & Real-time Guide](docs/WEBSOCKET_GUIDE.md)
- [Scaling with Redis Pub/Sub](docs/SCALING.md)
- [Recruiter Walkthrough](docs/RECRUITER_WALKTHROUGH.md)
