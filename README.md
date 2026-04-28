# Todos Web App

A full-stack task management application with JWT authentication, task CRUD, filtering, sorting, search, pagination, tags, and due dates. Everything runs in Docker — no local SDKs required.

## Tech Stack

| Layer    | Technology                                       |
|----------|--------------------------------------------------|
| Backend  | .NET 8 Web API, Entity Framework Core, SQLite    |
| Auth     | JWT Bearer tokens, BCrypt password hashing        |
| Frontend | React 19, TypeScript, Vite, TanStack Query v5    |
| Routing  | React Router v7                                   |
| HTTP     | Axios                                             |
| Linting  | StyleCop + Roslynator (.NET), ESLint (frontend)   |
| Testing  | xUnit, WebApplicationFactory (integration tests)  |
| Docs     | Swagger / OpenAPI                                 |
| Infra    | Docker, Docker Compose, nginx                     |

## Package Structure

```
packages/
  backend/        .NET 8 REST API with JWT auth, SQLite, EF Core
  frontend/       React + Vite SPA with TanStack Query
  integ-tests/    End-to-end API tests (xUnit + in-memory SQLite)
```

Each package has its own README with detailed documentation:

- [Backend README](packages/backend/README.md) — API endpoints, auth flow, data model, design decisions, linting setup
- [Frontend README](packages/frontend/README.md) — component architecture, routing, data fetching, styling, auth context
- [Integration Tests README](packages/integ-tests/README.md) — test infrastructure, full test coverage breakdown (58 tests)

## Prerequisites

- [Node.js 18+](https://nodejs.org/) (npm is used as the monorepo task runner)
- [Docker](https://www.docker.com/)

No .NET SDK, no global toolchains. Everything builds and runs inside Docker.

## Getting Started

### Development (with hot reload)

```bash
npm run dev:start
```

- Frontend (Vite dev server): http://localhost:5173
- Backend API: http://localhost:5079
- Swagger UI: http://localhost:5079/swagger

The backend uses `dotnet watch` for hot reload. The frontend mounts `src/` as a volume for Vite HMR.

```bash
npm run dev:stop
```

### Production

```bash
npm run prod:start
```

- Frontend (nginx): http://localhost:8080
- Backend API: http://localhost:5079

Nginx serves the built SPA and proxies `/api/*` requests to the backend.

```bash
npm run prod:stop
```

### Linting

Backend linting (StyleCop + Roslynator + .NET analyzers, warnings as errors):
```bash
npm run lint:backend
```

Frontend linting (ESLint) is baked into the build — it runs automatically as the first step of `npm run build` inside the frontend container. You can also run it standalone inside the frontend package with `npm run lint`.

### Testing

```bash
npm run test:integ
```

Builds a Docker image with both the backend and test projects, then runs all 58 integration tests against an in-memory SQLite database.

### Clean Up

```bash
npm run clean
```

Removes all containers, images, volumes, and local build artifacts (`node_modules`, `dist`, `bin`, `obj`).

## Scripts

| Script               | Description                                              |
|----------------------|----------------------------------------------------------|
| `npm run dev:build`  | Build development Docker images                          |
| `npm run dev:start`  | Start dev environment with hot reload                    |
| `npm run dev:stop`   | Stop dev environment                                     |
| `npm run prod:build` | Build production Docker images                           |
| `npm run prod:start` | Start production environment                             |
| `npm run prod:stop`  | Stop production environment                              |
| `npm run lint:backend` | Run backend linting (warnings as errors)               |
| `npm run test:integ` | Run integration tests in Docker                          |
| `npm run clean`      | Remove all containers, images, volumes, build artifacts  |

## API Overview

### Authentication (`/api/auth`) — no auth required

| Method | Endpoint              | Description         |
|--------|-----------------------|---------------------|
| POST   | `/api/auth/register`  | Create a new account |
| POST   | `/api/auth/login`     | Get a JWT token      |

### Tasks (`/api/tasks`) — requires `Authorization: Bearer <token>`

| Method | Endpoint          | Description                          |
|--------|-------------------|--------------------------------------|
| GET    | `/api/tasks`      | List tasks (paginated, filterable)   |
| GET    | `/api/tasks/{id}` | Get a single task                    |
| POST   | `/api/tasks`      | Create a task                        |
| PUT    | `/api/tasks/{id}` | Update a task                        |
| DELETE | `/api/tasks/{id}` | Delete a task                        |

See the [Backend README](packages/backend/README.md) for full request/response examples, query parameters, and error formats.

## Assumptions & Trade-Offs

- **No repository pattern.** Services query `AppDbContext` directly. For a project this size, an extra abstraction adds complexity without meaningful benefit. In a larger codebase, a repository layer would make sense for testability and separation.
- **Tags stored as JSON.** Tags are serialized as a JSON string array in a single column rather than a normalized join table. This keeps the schema simple and is sufficient for filtering via `LIKE`, but wouldn't scale well for tag-based aggregation or indexing.
- **JWT key via environment variable.** The signing key is injected through environment variables (or `appsettings.Development.json` for local dev) rather than committed to `appsettings.json`. In production, this should come from a secrets manager.
- **SQLite for simplicity.** SQLite keeps the setup zero-dependency (no external database server). The EF Core abstraction means swapping to PostgreSQL or SQL Server is a config change, not a rewrite.
- **No refresh tokens.** Tokens expire after 60 minutes with no refresh flow. For a production app, a refresh token mechanism would improve UX without compromising security.
- **Status as strings, not enums.** Status values are validated via a shared constants class rather than a database enum. This keeps the migration story simple and avoids EF Core enum mapping quirks with SQLite.
- **No real-time updates.** Task lists are refreshed via React Query's invalidation on mutation. For a collaborative app, SignalR or WebSockets would be needed.

## What I'd Build Next

- **Refresh token flow** — silent token renewal to avoid forcing re-login every hour.
- **Frontend tests** — Vitest + React Testing Library for key flows (login, task CRUD, error states).
- **Rate limiting** — protect auth endpoints from brute-force attempts.
- **Task priorities** — a priority field (low/medium/high) with sorting support.
- **Bulk operations** — multi-select and batch status updates or deletes.
- **Optimistic updates** — update the UI immediately on mutation, roll back on failure.
- **CI/CD pipeline** — GitHub Actions to lint, test, build, and push Docker images on every PR.
