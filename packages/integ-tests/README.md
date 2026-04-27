# TodosApi — Integration Tests

End-to-end API tests for the TodosApi backend. Uses `WebApplicationFactory` to spin up the full ASP.NET Core application in-process with an in-memory SQLite database, then exercises every endpoint through real HTTP requests.

## Project Structure

```
packages/integ-tests/
├── Tests/
│   ├── CustomWebApplicationFactory.cs   # Test server setup with in-memory SQLite
│   ├── AuthTests.cs                     # Registration and login endpoint tests
│   └── TaskTests.cs                     # Task CRUD, filtering, sorting, pagination tests
├── TodosApi.Tests.csproj               # Test project file
├── Dockerfile                           # Standalone test runner container
└── global.json                          # .NET SDK version pin
```

## Test Infrastructure

### CustomWebApplicationFactory

Extends `WebApplicationFactory<Program>` to create an isolated test server:

- Replaces the production SQLite database with an in-memory SQLite connection
- Runs EF Core migrations on startup to create the schema
- Provides `ResetDatabase()` to truncate all tables between tests (called in each test constructor)
- The in-memory connection stays open for the lifetime of the factory, then is disposed

Each test class uses `IClassFixture<CustomWebApplicationFactory>` so the factory (and its in-memory database) is shared across tests in the same class, with `ResetDatabase()` ensuring a clean slate.

### Authentication Helper

`TaskTests` includes a `CreateAuthenticatedClient()` helper that:
1. Creates a new `HttpClient` from the factory
2. Registers a user with a unique email
3. Extracts the JWT token from the response
4. Sets the `Authorization: Bearer` header on the client
5. Returns the authenticated client for use in tests

## Test Coverage

### AuthTests (16 tests)

**Registration — success:**
- Returns 201 with token and email
- Token can be used for authenticated endpoints

**Registration — validation:**
- Duplicate email → 409
- Invalid email format → 400
- Short password (< 8 chars) → 400
- Missing email → 400
- Missing password → 400
- Empty body → 400
- Empty email string → 400
- Empty password string → 400

**Login — success:**
- Valid credentials → 200 with token and email
- Token can be used for authenticated endpoints

**Login — failures:**
- Wrong password → 401
- Non-existent user → 401
- Missing email → 400
- Missing password → 400
- Empty body → 400

### TaskTests (42 tests)

**Authentication required:**
- All 5 endpoints return 401 without a token
- Invalid JWT token → 401

**Create task:**
- Minimal fields (title only) → 201 with defaults (status: Pending, empty tags)
- All fields (title, description, dueDate, tags) → 201
- Timestamps (createdAt, updatedAt) are present
- Missing title → 400
- Empty title → 400
- Empty body → 400

**Get task by ID:**
- Own task → 200 with full data
- Non-existent ID → 404
- Other user's task → 404 (user isolation)

**Update task:**
- All fields → 200 with updated values
- Status change to Completed → 200
- Non-existent ID → 404
- Other user's task → 404 (user isolation)
- Missing title → 400
- Missing status → 400
- Invalid status value → 400
- Clearing optional fields (null description, tags, dueDate) → 200

**Delete task:**
- Own task → 204, then 404 on re-fetch
- Non-existent ID → 404
- Other user's task → 404 (original task still exists)
- Already deleted → 404

**Pagination:**
- Default pagination returns paged response shape (items, page, pageSize, totalCount)
- Custom pageSize is respected
- Second page returns different items
- Beyond last page returns empty items

**User isolation:**
- User A's tasks are not visible to User B

**Status filter:**
- Filter by valid status returns only matching tasks
- Invalid status → 400 with validation error

**Search:**
- Search by title (case-insensitive)
- Search by description
- Case-insensitive matching
- No match returns empty list

**Tag filter:**
- Filter by tag returns matching tasks
- Non-existent tag returns empty list

**Due date range filter:**
- dueDateFrom + dueDateTo returns tasks in range
- dueDateFrom only returns tasks on or after
- dueDateTo only returns tasks on or before

**Sorting:**
- Sort by createdAt ascending/descending
- Sort by dueDate ascending
- Sort by status ascending
- Default sort is createdAt descending

**Sort validation:**
- Invalid sortBy field → 400
- Invalid sortDirection → 400

**Combined filters:**
- Status + search applied together

**Empty state:**
- No tasks returns empty list with totalCount: 0

**Full lifecycle:**
- Create → Read → Update → Verify update → Delete → Verify deletion

## Running Tests

From the monorepo root:
```bash
npm run test:integ
```

This builds a Docker image with both the backend and test projects, then runs `dotnet test` inside the container. The build context is the repo root so both `packages/backend/` and `packages/integ-tests/` are available.

## Docker

The Dockerfile uses a single-stage build:

| Base Image                          | Purpose                                    |
|-------------------------------------|--------------------------------------------|
| `mcr.microsoft.com/dotnet/sdk:8.0`  | Restore, build, and run tests              |

The build context must be the repository root (not `packages/integ-tests/`) because the test project references `packages/backend/TodosApi.csproj`.

```dockerfile
COPY packages/backend/TodosApi.csproj packages/backend/
COPY packages/integ-tests/TodosApi.Tests.csproj packages/integ-tests/
RUN dotnet restore packages/integ-tests/TodosApi.Tests.csproj
```

The entrypoint runs the tests directly:
```dockerfile
ENTRYPOINT ["dotnet", "test", "packages/integ-tests/TodosApi.Tests.csproj", "--verbosity", "normal"]
```

## Dependencies

| Package                                  | Version  | Purpose                              |
|------------------------------------------|----------|--------------------------------------|
| `Microsoft.AspNetCore.Mvc.Testing`       | 8.0.11   | In-process test server               |
| `Microsoft.EntityFrameworkCore.Sqlite`   | 8.0.11   | In-memory SQLite for test isolation  |
| `xunit`                                  | 2.9.2    | Test framework                       |
| `xunit.runner.visualstudio`              | 2.8.2    | VS/CLI test runner adapter           |
| `Microsoft.NET.Test.Sdk`                 | 17.11.1  | Test SDK for `dotnet test`           |

The test project also has a `ProjectReference` to `../backend/TodosApi.csproj` to access the application's `Program` class and all its types.
