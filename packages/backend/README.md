# TodosApi — Backend

A .NET 8 REST API for task management with JWT authentication, built on SQLite and Entity Framework Core. Runs entirely in Docker.

## Project Structure

```
packages/backend/
├── Constants/
│   └── TaskStatuses.cs            # Valid status values (Pending, In Progress, Completed)
├── Controllers/
│   ├── AuthController.cs          # Registration and login endpoints
│   └── TasksController.cs         # Task CRUD + listing with filters
├── DTOs/
│   ├── Auth/
│   │   ├── AuthResponse.cs        # JWT token + email response
│   │   ├── LoginRequest.cs        # Email + password
│   │   └── RegisterRequest.cs     # Email + password (validated)
│   ├── Tasks/
│   │   ├── CreateTaskRequest.cs   # Title, description, dueDate, tags
│   │   ├── UpdateTaskRequest.cs   # Full update with status
│   │   ├── TaskListRequest.cs     # Pagination, filtering, sorting params
│   │   ├── TaskResponse.cs        # Task output shape
│   │   └── PagedResponse.cs       # Generic paginated wrapper
│   └── ErrorResponse.cs           # Standardized error shape
├── Data/
│   └── AppDbContext.cs            # EF Core context with Fluent API config
├── Exceptions/
│   ├── ConflictException.cs       # 409 — e.g. duplicate email
│   └── NotFoundException.cs       # 404
├── Middleware/
│   └── GlobalExceptionMiddleware.cs  # Catches exceptions → JSON errors
├── Migrations/
│   └── 20240101000000_InitialCreate.cs
├── Models/
│   ├── TodoTask.cs                # Task entity
│   └── User.cs                    # User entity
├── Services/
│   ├── IAuthService.cs            # Auth contract
│   ├── AuthService.cs             # Registration, login, JWT generation
│   ├── ITaskService.cs            # Task contract
│   └── TaskService.cs             # Task CRUD, filtering, pagination
├── Program.cs                     # App bootstrap and DI configuration
├── TodosApi.csproj                # Project file (.NET 8)
├── Directory.Build.props          # Analyzers and code quality settings
├── .editorconfig                  # C# code style and naming rules
├── Dockerfile                     # Multi-stage: dev → test → openapi-export → build → runtime
├── appsettings.json               # Default config (DB, JWT issuer/audience, logging)
├── appsettings.Development.json   # Dev-specific settings (JWT signing key, log levels)
├── global.json                    # Pins .NET SDK version (8.0.420, latestPatch rollforward)
└── openapi.json                   # Exported OpenAPI spec (generated from openapi-export stage)
```

## API Endpoints

### Authentication (`/api/auth`)

No authentication required.

| Method | Path              | Description              | Status Codes       |
|--------|-------------------|--------------------------|--------------------|
| POST   | `/api/auth/register` | Create a new account  | 201, 400, 409      |
| POST   | `/api/auth/login`    | Get a JWT token       | 200, 400, 401      |

**Register** — `POST /api/auth/register`
```json
{ "email": "user@example.com", "password": "min8chars" }
```
Returns `{ "token": "...", "email": "user@example.com" }`.
Throws 409 if the email is already registered.

**Login** — `POST /api/auth/login`
```json
{ "email": "user@example.com", "password": "min8chars" }
```
Returns the same shape. Returns 401 on invalid credentials.

### Tasks (`/api/tasks`)

All endpoints require `Authorization: Bearer <token>`.

| Method | Path              | Description                        | Status Codes       |
|--------|-------------------|------------------------------------|---------------------|
| GET    | `/api/tasks`      | List tasks (paginated, filterable) | 200, 400, 401       |
| GET    | `/api/tasks/{id}` | Get a single task                  | 200, 401, 404       |
| POST   | `/api/tasks`      | Create a task                      | 201, 400, 401       |
| PUT    | `/api/tasks/{id}` | Update a task                      | 200, 400, 401, 404  |
| DELETE | `/api/tasks/{id}` | Delete a task                      | 204, 401, 404       |

**List tasks** supports these query parameters:

| Parameter     | Type     | Default     | Description                                      |
|---------------|----------|-------------|--------------------------------------------------|
| `page`        | int      | 1           | Page number (min: 1)                              |
| `pageSize`    | int      | 10          | Items per page (1–100)                            |
| `status`      | string   | —           | Filter: `Pending`, `In Progress`, `Completed`     |
| `search`      | string   | —           | Case-insensitive search on title and description  |
| `tag`         | string   | —           | Filter by tag name                                |
| `dueDateFrom` | DateOnly | —           | Filter tasks due on or after this date            |
| `dueDateTo`   | DateOnly | —           | Filter tasks due on or before this date           |
| `sortBy`      | string   | `createdAt` | Sort field: `createdAt`, `dueDate`, `status`      |
| `sortDirection`| string  | `desc`      | `asc` or `desc`                                   |

**Create task** — `POST /api/tasks`
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "dueDate": "2025-01-15",
  "tags": ["shopping", "personal"]
}
```

**Update task** — `PUT /api/tasks/{id}`
```json
{
  "title": "Buy groceries",
  "description": "Updated list",
  "status": "In Progress",
  "dueDate": "2025-01-16",
  "tags": ["shopping"]
}
```

### Error Response Shape

All errors follow a consistent format:
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": {
    "sortBy": ["Invalid sort field. Valid values: createdAt, dueDate, status"]
  }
}
```

## Authentication Flow

1. User registers or logs in via `/api/auth/*`
2. Server validates credentials, hashes passwords with BCrypt
3. On success, a JWT is generated with `NameIdentifier` (user ID) and `Email` claims
4. Token is signed with HMAC-SHA256; the signing key is configured in `appsettings.Development.json` (dev) or via the `Jwt__Key` environment variable (Docker/production)
5. Client sends `Authorization: Bearer <token>` on subsequent requests
6. The `[Authorize]` attribute on `TasksController` triggers JWT validation
7. `TasksController.GetUserId()` extracts the user ID from the token claims
8. All task queries are scoped to the authenticated user — users can only see their own tasks

Token settings (configurable in `appsettings.json`):
- Issuer: `TodosApi`
- Audience: `TodosApiUsers`
- Expiry: 60 minutes (default)
- Clock skew: zero (strict expiry)

## Data Model

```
┌──────────────┐       ┌──────────────────┐
│    Users     │       │    TodoTasks      │
├──────────────┤       ├──────────────────┤
│ Id (PK)      │──┐    │ Id (PK)          │
│ Email (UQ)   │  │    │ Title            │
│ PasswordHash │  └───→│ UserId (FK, IX)  │
│ CreatedAt    │       │ Description      │
└──────────────┘       │ Status           │
                       │ DueDate          │
                       │ Tags (JSON)      │
                       │ CreatedAt        │
                       │ UpdatedAt        │
                       └──────────────────┘
```

- SQLite database, configured via `ConnectionStrings:DefaultConnection`
- Tags are stored as a JSON-serialized string array
- User deletion cascades to all their tasks
- Email has a unique index
- Migrations auto-apply in development mode

## Request Pipeline

```
Request
  → GlobalExceptionMiddleware (catches exceptions → JSON error responses)
  → Authentication (JWT Bearer validation)
  → Authorization ([Authorize] attribute check)
  → Controller action
  → Service layer (business logic + EF Core queries)
  → Response
```

The `GlobalExceptionMiddleware` maps exceptions to HTTP status codes:
- `ConflictException` → 409
- `NotFoundException` → 404
- `ArgumentException` → 400
- Unhandled exceptions → 500 (logged)

## Design Decisions

- **Service layer pattern**: Controllers are thin — they validate query params and delegate to `IAuthService`/`ITaskService`. Business logic lives in the services.
- **Interface-based DI**: Services are registered as scoped via interfaces, making them testable and swappable.
- **File-scoped namespaces**: Enforced via `.editorconfig` to reduce nesting.
- **No repository pattern**: Services query `AppDbContext` directly. For a project this size, an extra abstraction layer adds complexity without benefit.
- **Tags as JSON**: Stored as a serialized `string[]` in a single column rather than a separate table. Simpler schema, good enough for tag filtering via `LIKE`.
- **Fluent API over attributes**: Entity configuration is in `AppDbContext.OnModelCreating()` rather than data annotations on models, keeping models clean.
- **Partial Program class**: `public partial class Program { }` at the bottom of `Program.cs` makes the entry point accessible to `WebApplicationFactory<Program>` in integration tests.

## Linting and Code Quality

Analyzers run automatically on every `dotnet build`. Configuration lives in two files:

**`Directory.Build.props`** — enables analyzers and pulls in packages:
- `EnforceCodeStyleInBuild: true` — code style rules checked at build time
- `AnalysisLevel: latest-recommended` — latest .NET analyzer rules
- `StyleCop.Analyzers` — consistent code style (documentation rules disabled)
- `Roslynator.Analyzers` — additional code quality checks

**`.editorconfig`** — defines the rules:
- Naming: PascalCase publics, `_camelCase` private fields, `I` prefix for interfaces, `Async` suffix for async methods
- Style: file-scoped namespaces, `var` only when type is apparent, pattern matching preferred
- Formatting: Allman braces, 4-space indentation, consistent spacing

## Docker

The Dockerfile has five stages:

| Stage            | Base Image                          | Purpose                                          |
|------------------|-------------------------------------|--------------------------------------------------|
| `dev`            | `mcr.microsoft.com/dotnet/sdk:8.0`  | Development with hot reload (`dotnet watch run`)  |
| `test`           | (extends `dev`)                     | Runs unit tests with code coverage (Coverlet, 60% line threshold) |
| `openapi-export` | (extends `dev`)                     | Builds the project and exports `openapi.json` via `dotnet swagger tofile` |
| `build`          | (extends `dev`)                     | `dotnet publish -c Release` (depends on `test` stage passing) |
| `runtime`        | `mcr.microsoft.com/dotnet/aspnet:8.0`| Production — runtime only, no SDK; includes `curl` for healthchecks |

The monorepo also builds a shared SDK image (`todos-monorepo/sdk`) used by the frontend and integration test containers. The SDK must be built before running `docker compose`.

## Scripts (from monorepo root)

| Script            | Command                          | Description                                    |
|-------------------|----------------------------------|------------------------------------------------|
| `npm run dev:build`  | Build SDK dev image + `docker compose -f docker-compose.dev.yml build` | Build dev images |
| `npm run dev:start`  | `docker compose -f docker-compose.dev.yml up` | Start dev environment with hot reload |
| `npm run dev:stop`   | `docker compose -f docker-compose.dev.yml down` | Stop dev environment |
| `npm run prod:build` | Build SDK image + `docker compose build` | Build production images |
| `npm run prod:start` | `docker compose up` | Start production environment |
| `npm run prod:stop`  | `docker compose down` | Stop production environment |
| `npm run test:integ` | Run integration tests via docker compose `test` profile | Run integration tests against the backend |
| `npm run clean`      | Remove containers, images, volumes, and build artifacts | Full cleanup |

## Configuration

**`appsettings.json`** — shared settings (no secrets):
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=todos.db"
  },
  "Jwt": {
    "Issuer": "TodosApi",
    "Audience": "TodosApiUsers",
    "ExpiryInMinutes": 60
  }
}
```

**`appsettings.Development.json`** — dev-only settings (includes JWT signing key):
```json
{
  "Jwt": {
    "Key": "SuperSecretKeyForDevelopmentThatIsLongEnoughForHS256Algorithm!"
  }
}
```

In Docker, the connection string and JWT key are overridden via environment variables:
```
ConnectionStrings__DefaultConnection=Data Source=/app/data/todos.db
Jwt__Key=SuperSecretKeyForDevelopmentThatIsLongEnoughForHS256Algorithm!
```

The JWT key should be replaced with a proper secret in production via environment variables or a secrets manager.

## Dependencies

| Package                                        | Version  | Purpose                        |
|------------------------------------------------|----------|--------------------------------|
| `Microsoft.EntityFrameworkCore.Sqlite`          | 8.0.11   | SQLite database provider       |
| `Microsoft.EntityFrameworkCore.Design`          | 8.0.11   | EF Core migrations tooling     |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | 8.0.11   | JWT authentication middleware  |
| `BCrypt.Net-Next`                               | 4.0.3    | Password hashing               |
| `Swashbuckle.AspNetCore`                        | 6.9.0    | Swagger/OpenAPI documentation  |
| `StyleCop.Analyzers`                            | 1.2.0-β  | Code style analysis (via `Directory.Build.props`) |
| `Roslynator.Analyzers`                          | 4.12.9   | Code quality analysis (via `Directory.Build.props`) |

## Swagger

Swagger JSON is served in all environments at `http://localhost:5079/swagger/v1/swagger.json` (also used as the Docker healthcheck endpoint). The Swagger UI is available in development mode at `http://localhost:5079/swagger`. Click "Authorize" and paste your JWT token to test authenticated endpoints.
