# Integration Tests

End-to-end API tests for the TodosApi backend. Uses the `@todos/sdk` generated client to exercise every endpoint through real HTTP requests against a running backend instance. Tests run sequentially via Vitest.

## Project Structure

```
packages/integ-tests/
├── src/
│   ├── helpers.ts                 # Shared utilities: client factories, random email, register+login helper
│   ├── auth.test.ts               # Auth endpoint tests (register + login)
│   └── tasks.test.ts              # Task CRUD, pagination, filtering, sorting, isolation tests
├── Dockerfile                     # Single-stage Node image, runs vitest --run as entrypoint
├── vitest.config.ts               # Vitest config: sequential execution, extended timeouts
├── tsconfig.json                  # TypeScript config (noEmit, strict)
└── package.json                   # Dependencies and scripts
```

## Running

Via Docker (recommended — spins up backend + runs tests + tears down):
```bash
npm run test:integ
```

This uses the `test` profile in `docker-compose.dev.yml`. The test container waits for the backend healthcheck before running.

Or locally against an already-running backend:
```bash
cd packages/integ-tests
npm test
```

## Configuration

| Variable  | Default                        | Description       |
|-----------|--------------------------------|-------------------|
| `API_URL` | `http://localhost:5079/api`    | Backend base URL  |

In Docker, this is set to `http://backend:5079/api` via `docker-compose.dev.yml`.

## Test Helpers

`src/helpers.ts` provides shared utilities used across all test files:

| Helper              | Description                                                              |
|---------------------|--------------------------------------------------------------------------|
| `randomEmail()`     | Generates a unique email using timestamp + counter                       |
| `createClient()`    | Creates a bare Axios instance pointed at `API_URL`                       |
| `createApis(http)`  | Wraps an Axios instance with SDK's `createAuthApi` + `createTasksApi`    |
| `registerAndLogin()`| Registers a new user, sets the auth header, returns `{ http, apis, token, email }` |
| `rawClient(token?)` | Creates an Axios instance with `validateStatus: () => true` for asserting non-2xx status codes |

## Vitest Configuration

```typescript
test: {
  globals: true,
  testTimeout: 15000,      // 15s per test (network calls against real backend)
  hookTimeout: 30000,      // 30s for setup/teardown hooks
  sequence: { concurrent: false },  // Sequential execution (tests share backend state)
}
```

## Test Coverage (58 tests)

### Auth (16 tests)
- Register: success (201 + token), token usable for auth, duplicate email (409), invalid email, short password, missing/empty fields
- Login: success (200 + token), token usable for auth, wrong password (401), non-existent user, missing/empty fields

### Tasks (42 tests)
- Auth required: all endpoints return 401 without token, invalid token
- Create: minimal fields, all fields, timestamps, validation errors (missing/empty title, empty body)
- Get by ID: own task, not found (404), other user's task (404)
- Update: all fields, status change, not found, other user's task, validation (missing title/status, invalid status), clearing optional fields
- Delete: own task, not found, other user's task (still exists after), already deleted
- Pagination: default paged response, custom pageSize, second page different items, beyond last page empty
- User isolation: user A's tasks not visible to user B
- Filters: status (valid + invalid), search (title/description/case-insensitive/no match), tag (match + no match), due date range (from/to/both)
- Sorting: createdAt asc/desc, dueDate asc, status asc, default sort, invalid sortBy (400), invalid sortDirection (400)
- Combined: status + search filter
- Empty state: new user sees empty list
- Full lifecycle: create → read → update → verify → delete → verify

## Docker

The Dockerfile is a single-stage `node:22-alpine` image. It copies the pre-built `@todos/sdk` from the SDK Docker image (passed as a build context), installs dependencies, copies source files, and runs `vitest --run` as the entrypoint.

In `docker-compose.dev.yml`, the test container is behind the `test` profile and depends on the backend's healthcheck:

```yaml
integ-tests:
  profiles: [test]
  depends_on:
    backend:
      condition: service_healthy
```

## Dependencies

| Package        | Version  | Purpose                              |
|----------------|----------|--------------------------------------|
| `@todos/sdk`   | file:../sdk | Shared types and API client factories |
| `axios`        | ^1.15.2  | HTTP client                          |
| `vitest`       | ^4.1.5   | Test runner (dev)                    |
| `typescript`   | ~5.7.0   | Type checking (dev)                  |
| `@types/node`  | ^25.6.0  | Node.js type definitions (dev)       |
