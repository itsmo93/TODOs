# Todos Web App

A full-stack task management application with JWT authentication, task CRUD, filtering, sorting, search, pagination, tags, and due dates. Everything runs in Docker — no local SDKs required.

## Tech Stack
asd
| Layer    | Technology                                       |
|----------|--------------------------------------------------|
| Backend  | .NET 8 Web API, Entity Framework Core, SQLite    |
| Auth     | JWT Bearer tokens, BCrypt password hashing        |
| Frontend | React 19, TypeScript, Vite, TanStack Query v5    |
| Styling  | Bootstrap 5                                       |
| Routing  | React Router v7                                   |
| HTTP     | Axios                                             |
| SDK      | `@todos/sdk` — shared types + typed API client, generated from OpenAPI spec via `openapi-typescript` |
| Linting  | StyleCop + Roslynator (.NET), ESLint (frontend)   |
| Testing  | xUnit (backend unit), Vitest + React Testing Library (frontend unit), Vitest + SDK client (integration) |
| Docs     | Swagger / OpenAPI                                 |
| Infra    | Docker, Docker Compose, nginx                     |

## Package Structure

```
packages/
  backend/        .NET 8 REST API with JWT auth, SQLite, EF Core
  sdk/            Shared TypeScript SDK — generated types + typed API client from OpenAPI spec
  frontend/       React + Vite SPA with TanStack Query, Bootstrap 5
  integ-tests/    End-to-end API tests (Vitest + SDK client against live backend)
```

Each package has its own README with detailed documentation:

- [Backend README](packages/backend/README.md) — API endpoints, auth flow, data model, design decisions, linting setup
- [SDK README](packages/sdk/README.md) — code generation pipeline, exports, Docker build
- [Frontend README](packages/frontend/README.md) — component architecture, routing, data fetching, styling, auth context
- [Integration Tests README](packages/integ-tests/README.md) — test helpers, Vitest config, full test coverage breakdown (70 tests)

## Prerequisites

- [Node.js 18+](https://nodejs.org/) (npm is used as the monorepo task runner)
- [Docker](https://www.docker.com/)

No .NET SDK, no global toolchains. Everything builds and runs inside Docker.

## Getting Started

### Development (with hot reload)

Build the images first (includes the SDK):
```bash
npm run dev:build
```

Then start the dev environment:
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

Build and start (includes the SDK):
```bash
npm run prod:build
npm run prod:start
```

- Frontend (nginx): http://localhost:8080
- Backend API: http://localhost:5079

Nginx serves the built SPA and proxies `/api/*` requests to the backend.

```bash
npm run prod:stop
```

### Linting

Backend linting (StyleCop + Roslynator + .NET analyzers) runs automatically on every `dotnet build` inside the Docker container. Warnings are enforced at build time via `EnforceCodeStyleInBuild`.

Frontend linting (ESLint) is baked into the build — it runs automatically as the first step of `npm run build` inside the frontend container. You can also run it standalone inside the frontend package with `npm run lint`.

### Testing

Backend unit tests (xUnit) run automatically during the Docker production build — the `test` stage must pass before the `build` stage proceeds. Tests cover auth services, task services, controllers, middleware, and constants. Code coverage is enforced at 60% line threshold via Coverlet.

Integration tests (70 tests against a live backend):
```bash
npm run test:integ
```

This spins up the backend in Docker, waits for the healthcheck, runs all integration tests via Vitest, and tears everything down.

Frontend unit tests (8 test files covering auth and task components) run as part of the frontend Docker build (`vitest --run --coverage`). Code coverage is enforced via V8 with thresholds (60% statements/branches/lines, 55% functions). They can also be run standalone inside the frontend package with `npm run test`.

### Clean Up

```bash
npm run clean
```

Removes all containers, images, volumes, and local build artifacts (`node_modules`, `dist`, `coverage`, `src/generated`, `bin`, `obj`).

## Scripts

| Script               | Description                                              |
|----------------------|----------------------------------------------------------|
| `npm run dev:build`  | Build SDK + development Docker images                    |
| `npm run dev:start`  | Start dev environment with hot reload                    |
| `npm run dev:stop`   | Stop dev environment                                     |
| `npm run prod:build` | Build SDK + production Docker images                     |
| `npm run prod:start` | Start production environment                             |
| `npm run prod:stop`  | Stop production environment                              |
| `npm run test:integ` | Run 70 integration tests in Docker against live backend  |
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
- **JWT signing key in dev config.** The key in `appsettings.Development.json` and the Docker Compose files is a placeholder for local development only. It is not used in production. In a real deployment, the signing key would be injected via a secrets manager (e.g., AWS Secrets Manager, Azure Key Vault) and never committed to source control.
- **SQLite for simplicity.** SQLite keeps the setup zero-dependency (no external database server). The EF Core abstraction means swapping to PostgreSQL or SQL Server is a config change, not a rewrite.
- **No refresh tokens.** Tokens expire after 60 minutes with no refresh flow. For a production app, a refresh token mechanism would improve UX without compromising security.
- **No rate limiting.** Auth endpoints (`/api/auth/login`, `/api/auth/register`) are not rate-limited in this MVP. In production, middleware such as `AspNetCoreRateLimit` or an API gateway would be used to protect against brute-force and abuse.
- **Status as strings, not enums.** Status values are validated via a shared constants class rather than a database enum. This keeps the migration story simple and avoids EF Core enum mapping quirks with SQLite.
- **No real-time updates.** Task lists are refreshed via React Query's invalidation on mutation. For a collaborative app, SignalR or WebSockets would be needed.
- **Contract-first SDK.** Types and API client are generated from the backend's OpenAPI spec into a shared SDK package. This eliminates contract drift between frontend and backend, at the cost of an extra build step.

## Production Readiness

This MVP is built to demonstrate clean architecture and solid fundamentals. Moving to production would involve the following changes:

- **Database.** Replace SQLite with PostgreSQL or SQL Server. The EF Core abstraction means this is a connection string and provider swap — no rewrite needed. Add connection pooling and automated backups.
- **Secrets management.** Move the JWT signing key, connection strings, and any sensitive config out of environment variables and into a secrets manager (e.g., AWS Secrets Manager, Azure Key Vault, HashiCorp Vault).
- **Rate limiting.** Protect auth endpoints (`/api/auth/login`, `/api/auth/register`) from brute-force and credential stuffing. Options include `AspNetCoreRateLimit` middleware or rate limiting at the API gateway level.
- **API gateway.** Place an API gateway (e.g., AWS API Gateway, Azure API Management, Kong) in front of the backend for centralized routing, request throttling, TLS termination, and request/response transformation.
- **Load balancing.** Run multiple backend instances behind a load balancer. The app is already stateless (JWT auth, no server-side sessions), so horizontal scaling works out of the box.
- **HTTPS.** Enforce TLS everywhere — between the client and gateway, gateway and backend, and backend and database. The current setup runs over plain HTTP for local development convenience.
- **Refresh tokens.** Implement a refresh token flow with short-lived access tokens (e.g., 15 minutes) and longer-lived refresh tokens stored securely. This improves UX without compromising security.
- **CORS policy.** Lock down `AllowedOrigins` to specific production domains instead of the permissive local dev configuration.
- **Logging & monitoring.** Add structured logging (e.g., Serilog) with centralized log aggregation. Set up health check dashboards and alerting for error rates, latency, and resource usage.
- **CI/CD pipeline.** Automate linting, testing, building, and deploying via GitHub Actions (or similar). Run integration tests against a staging environment before promoting to production.