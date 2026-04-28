# Integration Tests

End-to-end API tests for the TodosApi backend. Uses the `@todos/sdk` generated client to exercise every endpoint through real HTTP requests against a running backend.

## Running

Start the backend first:
```bash
npm run dev:start
```

Then run the tests:
```bash
npm run test:integ
```

Or from this directory:
```bash
npm test
```

## Configuration

| Variable  | Default                        | Description       |
|-----------|--------------------------------|-------------------|
| `API_URL` | `http://localhost:5079/api`     | Backend base URL  |

## Test Coverage (58 tests)

### Auth (16 tests)
- Register: success (201 + token), duplicate email (409), invalid email, short password, missing/empty fields
- Login: success (200 + token), wrong password (401), non-existent user, missing/empty fields

### Tasks (42 tests)
- Auth required: all endpoints return 401 without token, invalid token
- Create: minimal fields, all fields, timestamps, validation errors
- Get by ID: own task, not found, other user's task (404)
- Update: all fields, status change, not found, other user's, validation, clearing optional fields
- Delete: own task, not found, other user's, already deleted
- Pagination: default, custom pageSize, second page, beyond last page
- User isolation: user A's tasks not visible to user B
- Filters: status, search (title/description/case-insensitive), tag, due date range
- Sorting: createdAt asc/desc, dueDate, status, default sort, validation
- Combined filters, empty state, full CRUD lifecycle
