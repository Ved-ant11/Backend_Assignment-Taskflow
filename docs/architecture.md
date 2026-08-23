# TaskFlow — Architecture Document

## System Overview

TaskFlow is a multi-tenant project management backend designed with clean layered architecture, secure authentication, and reliable background job processing.

## Component Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Client (Postman / Frontend)        │
└──────────────┬───────────────────────────────────────┘
               │ HTTP/REST
┌──────────────▼───────────────────────────────────────┐
│              Express API Server (:3000)                │
│                                                       │
│  ┌─────────┐  ┌────────────┐  ┌──────────┐          │
│  │ Routes  ├──► Controllers├──► Services  │          │
│  │         │  │            │  │           │          │
│  │ • Auth  │  │ • Parse    │  │ • Biz     │          │
│  │ • Proj  │  │   request  │  │   logic   │          │
│  │ • Task  │  │ • Format   │  │ • Org     │          │
│  │ • Comm  │  │   response │  │   scoping │          │
│  │ • Jobs  │  │            │  │           │          │
│  └─────────┘  └────────────┘  └─────┬────┘          │
│                                      │                │
│  ┌───────────────────────────────────▼──────────┐    │
│  │             Middleware Pipeline               │    │
│  │                                               │    │
│  │  helmet → cors → morgan → rateLimiter        │    │
│  │  → authenticate → requireRole → validate     │    │
│  │  → errorHandler                               │    │
│  └───────────────────────────────────────────────┘    │
└──────────────┬──────────────────────┬────────────────┘
               │                      │
    ┌──────────▼──────┐     ┌────────▼─────────┐
    │  PostgreSQL 16   │     │    Redis 7        │
    │                  │     │                   │
    │  Prisma ORM      │     │  • Job Queues     │
    │  • 8 tables       │     │  • Rate Limiting  │
    │  • Enums          │     │  • Dedup Keys     │
    │  • Indexes        │     │                   │
    │  • Full-text      │     │                   │
    └──────────────────┘     └────────┬──────────┘
                                      │
                           ┌──────────▼──────────┐
                           │   BullMQ Worker      │
                           │                      │
                           │  • Email Processor   │
                           │  • Concurrency: 5    │
                           │  • Rate: 50/min      │
                           │  • Retry: 3x exp     │
                           │  • DLQ on failure    │
                           └──────────────────────┘
```

## Data Model

### Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│    Users      │       │  Organizations   │       │ Refresh      │
│              │       │                  │       │ Tokens       │
│ • id (PK)    │◄──┐  │ • id (PK)        │       │              │
│ • email (UQ) │   │  │ • name           │       │ • id (PK)    │
│ • password   │   │  │ • slug (UQ)      │       │ • token_hash │
│   _hash      │   │  │                  │       │ • user_id FK │
│ • name       │   │  │                  │       │ • expires_at │
└──────┬───────┘   │  └────────┬─────────┘       │ • revoked_at │
       │           │           │                  └──────────────┘
       │    ┌──────┴───────────┴──────┐
       │    │     Org Members         │
       └────►                         │
            │ • id (PK)               │
            │ • user_id FK  ─ CASCADE │
            │ • org_id FK   ─ CASCADE │
            │ • role (enum)           │
            │                         │
            │ UQ(user_id, org_id)     │
            └─────────────────────────┘

┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│   Projects    │       │     Tasks         │       │  Comments     │
│              │       │                  │       │              │
│ • id (PK)    │◄──────┤ • id (PK)        │◄──────┤ • id (PK)    │
│ • name       │CASCADE│ • title          │CASCADE│ • content    │
│ • description│       │ • description    │       │ • task_id FK │
│ • org_id FK  │       │ • status (enum)  │       │ • author_id  │
│   ─ CASCADE  │       │ • priority (enum)│       │   FK RESTRICT│
│ • created_by │       │ • project_id FK  │       └──────────────┘
│   FK RESTRICT│       │ • created_by FK  │
│ • deleted_at │       │   ─ RESTRICT     │       ┌──────────────┐
│   (soft del) │       │ • due_date       │       │ Task         │
└──────────────┘       │ • deleted_at     │◄──────┤ Assignments  │
                       │   (soft del)     │CASCADE│              │
                       └──────────────────┘       │ • task_id FK │
                                                  │ • user_id FK │
                                                  │   ─ CASCADE  │
                                                  │ • assigned_by│
                                                  │              │
                                                  │ UQ(task,user)│
                                                  └──────────────┘
```

### PostgreSQL Enums
- **TaskStatus**: `todo`, `in_progress`, `review`, `done`
- **TaskPriority**: `low`, `medium`, `high`, `urgent`
- **OrgRole**: `org_admin`, `member`

### Index Strategy

| Table | Column(s) | Justification |
|---|---|---|
| users | email (UNIQUE) | Login lookups |
| org_members | (user_id, org_id) UNIQUE | Fast membership checks, prevent duplicates |
| org_members | org_id | List org members |
| projects | org_id | Multi-tenant query scoping |
| projects | deleted_at | Soft delete filter |
| tasks | project_id | List tasks per project |
| tasks | status | Filter by status |
| tasks | priority | Filter by priority |
| tasks | due_date | Date range queries |
| tasks | deleted_at | Soft delete filter |
| task_assignments | (task_id, user_id) UNIQUE | Prevent duplicate assignments |
| comments | task_id | List comments per task |
| refresh_tokens | token_hash (UNIQUE) | Token validation |
| refresh_tokens | user_id | "Logout all devices" query |
| tasks | tsvector(title, description) | Full-text search (GIN) |

## Data Flows

### Authentication Flow

```
Client                API Server              PostgreSQL
  │                      │                        │
  │  POST /auth/login    │                        │
  │ {email, password}    │                        │
  ├─────────────────────►│                        │
  │                      │  Find user by email    │
  │                      ├───────────────────────►│
  │                      │  user + memberships    │
  │                      │◄───────────────────────┤
  │                      │                        │
  │                      │  bcrypt.compare()      │
  │                      │                        │
  │                      │  Sign JWT (15min)      │
  │                      │  Sign Refresh (7d)     │
  │                      │                        │
  │                      │  Store refresh hash    │
  │                      ├───────────────────────►│
  │                      │                        │
  │  { accessToken,      │                        │
  │    refreshToken }    │                        │
  │◄─────────────────────┤                        │
```

### Task Assignment + Email Notification Flow

```
Client          API Server           PostgreSQL          Redis/BullMQ         Worker
  │                │                     │                    │                  │
  │ POST assign    │                     │                    │                  │
  ├───────────────►│                     │                    │                  │
  │                │ Verify task org     │                    │                  │
  │                ├────────────────────►│                    │                  │
  │                │ Verify assignee org │                    │                  │
  │                ├────────────────────►│                    │                  │
  │                │                     │                    │                  │
  │                │ Create assignment   │                    │                  │
  │                ├────────────────────►│                    │                  │
  │                │                     │                    │                  │
  │                │ Check dedup (NX 5s) │                    │                  │
  │                ├────────────────────────────────────────►│                  │
  │                │                     │                    │                  │
  │                │ Enqueue email job   │                    │                  │
  │                ├────────────────────────────────────────►│                  │
  │                │                     │                    │                  │
  │ 201 + jobId    │                     │                    │                  │
  │◄───────────────┤                     │                    │                  │
  │                │                     │                    │  Pick up job     │
  │                │                     │                    │◄────────────────►│
  │                │                     │                    │  Mock send email │
  │                │                     │                    │  (log to console)│
  │                │                     │                    │                  │
  │                │                     │                    │  Mark completed  │
  │                │                     │                    │◄────────────────►│
```

## Security Model

### Multi-Tenant Isolation
1. JWT contains `orgId` — middleware extracts it, never trusts client input
2. Every service query includes `WHERE org_id = ?`
3. Cross-tenant access → `403 Forbidden` (no resource details leaked)

### Token Security
- Refresh tokens stored as SHA-256 hashes (DB breach ≠ token compromise)
- Token rotation prevents reuse attacks
- "Logout all devices" revokes all user tokens

### Rate Limiting
- Auth endpoints: 10 req/min/IP via Redis-backed store
- Distributed limiting works across multiple API instances

## Technical Decisions

| Decision | Rationale |
|---|---|
| **Cursor pagination** | More scalable than offset; no COUNT queries; stable with concurrent writes |
| **Soft delete** | Preserves audit trail; enables future recovery; doesn't break FK references |
| **BullMQ over Celery** | Celery is Python-only; BullMQ is the Node.js standard for Redis-backed queues |
| **SHA-256 token hashing** | Prevents token theft from DB breach; cheap to compute for validation |
| **Assignment-first consistency** | DB assignment is source of truth; email is best-effort; no inconsistent state |
| **Zod validation** | Type-safe runtime validation with excellent TS inference |
