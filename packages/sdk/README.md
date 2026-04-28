# @todos/sdk

A shared TypeScript SDK for the Todos monorepo. Provides typed API client factories and all request/response types, generated from the backend's OpenAPI spec via `openapi-typescript`. Consumed by the frontend (and integration tests) as a local dependency.

## Project Structure

```
packages/sdk/
├── src/
│   ├── generated/
│   │   └── schema.ts             # Auto-generated types from OpenAPI spec (gitignored)
│   ├── client.ts                  # createAuthApi() and createTasksApi() factory functions
│   ├── types.ts                   # Re-exports generated request types + hand-written response types
│   └── index.ts                   # Public API barrel export
├── Dockerfile                     # Two-stage: builds backend → exports OpenAPI → generates + compiles SDK
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript config (emits to dist/)
└── openapi.json                   # Copied OpenAPI spec (gitignored, regenerated on build)
```

## How It Works

1. The backend's OpenAPI spec (`openapi.json`) is exported by building the .NET project and running `dotnet swagger tofile`
2. `openapi-typescript` reads the spec and generates `src/generated/schema.ts` with full path/component types
3. `src/types.ts` re-exports the generated request schemas (`RegisterRequest`, `LoginRequest`, `CreateTaskRequest`, `UpdateTaskRequest`) and defines hand-written response interfaces (`AuthResponse`, `TaskResponse`, `PagedResponse`, `ErrorResponse`, `TaskListParams`)
4. `src/client.ts` provides two factory functions that accept an Axios instance and return typed API objects
5. `src/index.ts` re-exports everything as the public API

Request types are derived from the OpenAPI spec so they stay in sync with the backend automatically. Response types are hand-written because the backend's Swagger output doesn't include response schemas for all endpoints.

## Exports

### Factory Functions

```typescript
import { createAuthApi, createTasksApi } from '@todos/sdk';

const authApi = createAuthApi(axiosInstance);
await authApi.register({ email, password });  // → AuthResponse
await authApi.login({ email, password });      // → AuthResponse

const tasksApi = createTasksApi(axiosInstance);
await tasksApi.list(params);                   // → PagedResponse<TaskResponse>
await tasksApi.get(id);                        // → TaskResponse
await tasksApi.create(data);                   // → TaskResponse
await tasksApi.update(id, data);               // → TaskResponse
await tasksApi.delete(id);                     // → void
```

### Types

| Type                | Source        | Description                                    |
|---------------------|---------------|------------------------------------------------|
| `RegisterRequest`   | Generated     | `{ email, password }`                          |
| `LoginRequest`      | Generated     | `{ email, password }`                          |
| `CreateTaskRequest` | Generated     | `{ title, description?, dueDate?, tags? }`     |
| `UpdateTaskRequest` | Generated     | `{ title, description?, status, dueDate?, tags? }` |
| `AuthResponse`      | Hand-written  | `{ token, email }`                             |
| `TaskResponse`      | Hand-written  | `{ id, title, description, status, dueDate, tags, createdAt, updatedAt }` |
| `PagedResponse<T>`  | Hand-written  | `{ items, page, pageSize, totalCount }`        |
| `ErrorResponse`     | Hand-written  | `{ statusCode, message, errors }`              |
| `TaskListParams`    | Hand-written  | Query params for task listing (page, status, search, sort, etc.) |

## Scripts

| Script              | Command                                                    | Description                                      |
|---------------------|------------------------------------------------------------|--------------------------------------------------|
| `npm run generate`  | Export OpenAPI spec from backend + run `openapi-typescript` | Regenerate `src/generated/schema.ts`             |
| `npm run build`     | `npm run generate && tsc`                                  | Generate types + compile to `dist/`              |

The `generate` script requires the backend to be buildable locally (it runs `export-openapi.sh` and copies the resulting `openapi.json`).

## Docker Build

In CI/Docker, the SDK is built via its own `Dockerfile` which runs from the monorepo root:

| Stage            | Base Image                          | Purpose                                          |
|------------------|-------------------------------------|--------------------------------------------------|
| `openapi-export` | `mcr.microsoft.com/dotnet/sdk:8.0`  | Builds the .NET backend and exports `openapi.json` via `dotnet swagger tofile` |
| `sdk-build`      | `node:22-alpine`                    | Runs `openapi-typescript` + `tsc` to produce `dist/` |

The resulting image is used as a build context by the frontend and integration test Dockerfiles:

```yaml
# docker-compose.dev.yml
frontend:
  build:
    additional_contexts:
      sdk: docker-image://todos-monorepo/sdk:dev
```

The monorepo root scripts (`npm run dev:build`, `npm run prod:build`) build the SDK image before the other services.

## Dependencies

| Package              | Version  | Purpose                              |
|----------------------|----------|--------------------------------------|
| `axios`              | ^1.15.2  | Peer-ish dependency for typed client factories (AxiosInstance type) |
| `openapi-typescript` | ^7.8.0   | Generates TypeScript types from OpenAPI spec (dev only) |
| `typescript`         | ~5.7.0   | Compiles to `dist/` with declarations (dev only) |

## Gitignored Artifacts

- `dist/` — compiled output
- `openapi.json` — copied from backend during generation
- `src/generated/` — auto-generated types from the OpenAPI spec
