# TaskFlow — Multi-Tenant Project Management Backend

A production-ready backend for **TaskFlow**, a lightweight project management system featuring multi-tenant architecture, organization-based RBAC, background job processing, and comprehensive testing.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Docker Compose                      │
│                                                      │
│  ┌──────────────┐    ┌──────────────────────────┐   │
│  │   Express     │    │    BullMQ Worker          │   │
│  │   API Server  │    │    (Email Processor)      │   │
│  │   :3000       │    │                           │   │
│  │               │    │  • 3 retries              │   │
│  │  Routes       │    │  • Exponential backoff    │   │
│  │  Controllers  │    │  • Dead letter queue      │   │
│  │  Services     │    │  • 50 emails/min limit    │   │
│  │  Prisma ORM   │    │                           │   │
│  └──────┬───┬────┘    └────────────┬──────────────┘  │
│         │   │                      │                  │
│         │   │    ┌─────────────┐   │                  │
│         │   └────►   Redis 7   ◄───┘                  │
│         │        │   :6379     │                      │
│         │        └─────────────┘                      │
│         │                                             │
│    ┌────▼────────────┐                                │
│    │  PostgreSQL 16   │                                │
│    │  :5432           │                                │
│    └──────────────────┘                                │
└─────────────────────────────────────────────────────┘
```

## Tech Stack

| Component | Technology |
|---|---|
| Language | TypeScript (Node.js) |
| Framework | Express.js |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Job Queue | Redis + BullMQ |
| Worker | BullMQ Worker |
| Validation | Zod |
| Auth | JWT (access + refresh tokens) |
| Containers | Docker Compose |
| Testing | Vitest + Supertest |
| API Docs | Swagger/OpenAPI + Postman |

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development)

### Using Docker Compose (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd taskflow

# Start all services (API + Worker + PostgreSQL + Redis)
docker compose up --build

# In a separate terminal, run migrations and seed data
docker compose exec api npx prisma migrate deploy
docker compose exec api npx prisma db seed
```

The API will be available at **http://localhost:3000**

### Local Development

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env to point to your local PostgreSQL and Redis

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed the database
npx prisma db seed

# Start API server
npm run dev

# Start worker (in separate terminal)
npm run dev:worker
```

## Production Deployment (Cloud VPS)

To deploy to a production environment (like AWS EC2, DigitalOcean Droplet, or Google Cloud VM):

1. **Clone your repository** onto the production server.
2. **Create a production `.env.production` file**:
   ```bash
   cp .env.example .env.production
   # IMPORTANT: Edit the secrets (JWT_ACCESS_SECRET, etc) and set NODE_ENV=production
   ```
3. **Start the production stack**:
   We use `docker-compose.prod.yml` which prevents the database/Redis ports from being exposed to the public internet, and binds the API strictly to `127.0.0.1`.
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. **Run migrations**:
   ```bash
   docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy
   ```
5. **Reverse Proxy**: Setup Nginx or Caddy on the host machine to route external HTTP/HTTPS traffic to `http://127.0.0.1:3000`.

## API Documentation

- **Swagger UI**: http://localhost:3000/api-docs
- **Postman Collection**: Import `docs/TaskFlow.postman_collection.json`
- **Health Check**: http://localhost:3000/health

## Test Credentials (After Seeding)

| Email | Password | Organization | Role |
|---|---|---|---|
| alice@acme.com | password123 | Acme Corporation | org_admin |
| bob@acme.com | password123 | Acme Corporation | member |
| charlie@acme.com | password123 | Acme Corporation | member |
| diana@globex.com | password123 | Globex Industries | org_admin |
| eve@globex.com | password123 | Globex Industries | member |

## API Endpoints

### Authentication
| Method | Endpoint | Description | Rate Limited |
|---|---|---|---|
| POST | `/auth/register` | Register user + create org | 10/min/IP |
| POST | `/auth/login` | Login with email/password | 10/min/IP |
| POST | `/auth/refresh` | Refresh access token (rotates) | 10/min/IP |
| POST | `/auth/logout` | Revoke refresh token | 10/min/IP |
| POST | `/auth/logout-all` | Logout from all devices | Auth |

### Projects
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/projects` | Create project | Any member |
| GET | `/projects` | List org projects | Any member |
| GET | `/projects/:id` | Get project detail | Any member |
| PATCH | `/projects/:id` | Update project | Any member |
| DELETE | `/projects/:id` | Soft-delete project | **Admin only** |
| GET | `/projects/:id/dashboard` | Task counts by status | Any member |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| POST | `/projects/:id/tasks` | Create task |
| GET | `/projects/:id/tasks` | List tasks (filtered, paginated) |
| GET | `/tasks/:id` | Get task detail |
| PATCH | `/tasks/:id` | Update task |
| DELETE | `/tasks/:id` | Soft-delete task |
| POST | `/tasks/:id/assign` | Assign user → triggers email job |
| DELETE | `/tasks/:id/assign/:userId` | Unassign user |
| PATCH | `/tasks/bulk-status` | ★ Bulk status update |
| GET | `/tasks/search?q=` | ★ Full-text search |

### Comments
| Method | Endpoint | Description |
|---|---|---|
| POST | `/tasks/:id/comments` | Add comment |
| GET | `/tasks/:id/comments` | List comments |
| PATCH | `/comments/:id` | Update own comment |
| DELETE | `/comments/:id` | Delete own comment |

### Jobs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/jobs/:id` | Get job status |

## Testing

```bash
# Ensure PostgreSQL and Redis are running, then:
npm run test

# With coverage report
npm run test:coverage
```

### Test Coverage
- **Unit tests**: JWT helpers, pagination logic, task assignment validation
- **Integration tests**: Auth flow, task CRUD, cross-tenant isolation (403), project RBAC

## Key Technical Decisions

### Multi-Tenant Isolation
- `orgId` is extracted from the JWT, **never from client input**
- Every service-layer query is scoped by `orgId`
- Cross-tenant access returns `403 Forbidden` without leaking resource details

### Authentication
- bcrypt with cost factor **12** (meets OWASP minimum)
- Access tokens: **15-minute TTL** (short-lived, stateless)
- Refresh tokens: **7-day TTL**, stored as SHA-256 hashes in DB
- **Token rotation**: Used refresh tokens are immediately revoked

### Background Jobs
- **Consistency strategy**: Assignment is persisted first, then email job is enqueued. If enqueue fails, the assignment stands (it's the source of truth). This is "best-effort notification" — no inconsistent state possible.
- **Retry**: 3 attempts with exponential backoff (1s → 2s → 4s)
- **Dead letter**: Failed jobs after 3 retries are kept in the queue as failed for inspection
- **Rate limiting**: 50 emails/minute global limit
- **Deduplication**: Redis NX key with 5s TTL prevents duplicate notifications

### Soft Delete
- Projects and tasks use `deleted_at` timestamp instead of hard delete
- All list queries filter `WHERE deleted_at IS NULL`
- Preserves audit trail and enables future "trash" recovery features

### CASCADE / RESTRICT Strategy
- **CASCADE**: Org deletion cascades to members, projects, tasks (full cleanup)
- **RESTRICT**: User deletion is restricted if they created projects/tasks (audit trail)
- **CASCADE**: Task deletion cascades to assignments and comments (cleanup)

## Project Structure

```
src/
├── config/          # Environment, database, Redis, queue setup
├── middleware/      # Auth, RBAC, rate limiting, validation, errors
├── modules/
│   ├── auth/        # Register, login, refresh, logout
│   ├── projects/    # CRUD + dashboard
│   ├── tasks/       # CRUD + assign + bulk + search
│   ├── comments/    # CRUD
│   └── jobs/        # Job status endpoint
├── jobs/
│   └── processors/  # Email notification processor
├── utils/           # JWT, pagination, error classes
└── types/           # TypeScript type augmentations
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_HOST` | Redis hostname | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `JWT_ACCESS_SECRET` | Access token signing secret | Required (min 16 chars) |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | Required (min 16 chars) |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost factor | `12` |
| `PORT` | API server port | `3000` |

## License

MIT
