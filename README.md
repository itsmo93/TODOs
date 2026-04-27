# Todos Web App

A full-stack to-do task management application with user authentication, task CRUD, filtering, sorting, search, pagination, tags, and due dates.

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Backend  | .NET 8 Web API, Entity Framework Core, SQLite   |
| Auth     | JWT Bearer tokens, BCrypt password hashing       |
| Frontend | React 19, TypeScript, Vite, TanStack Query v5   |
| Routing  | React Router v7                                  |
| HTTP     | Axios                                            |
| Docs     | Swagger / OpenAPI                                |

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/) (includes npm)

## Getting Started

### 1. Backend

```bash
cd backend/TodosApi
dotnet restore
dotnet run
```

- The API starts at **http://localhost:5062**
- Swagger UI is available at **http://localhost:5062/swagger** (development mode)
- Database migrations are applied automatically on startup — no manual migration step needed
- SQLite database file (`todos.db`) is created in the project directory

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

- The app starts at **http://localhost:5173**
- Vite dev server proxies all `/api` requests to the backend at `http://localhost:5062`

### 3. Use the App

1. Open http://localhost:5173 in your browser
2. Register a new account with an email and password (min 8 characters)
3. Start creating, editing, filtering, and managing your tasks

## API Endpoints

### Authentication

| Method | Endpoint              | Description         | Auth |
|--------|-----------------------|---------------------|------|
| POST   | `/api/auth/register`  | Register a new user | No   |
| POST   | `/api/auth/login`     | Log in              | No   |

### Tasks

| Method | Endpoint          | Description                          | Auth |
|--------|-------------------|--------------------------------------|------|
| GET    | `/api/tasks`      | List tasks (paginated, filterable)   | Yes  |
| GET    | `/api/tasks/{id}` | Get a single task                    | Yes  |
| POST   | `/api/tasks`      | Create a task                        | Yes  |
| PUT    | `/api/tasks/{id}` | Update a task                        | Yes  |
| DELETE | `/api/tasks/{id}` | Delete a task                        | Yes  |

#### Query Parameters for `GET /api/tasks`

| Parameter       | Type   | Default     | Description                                  |
|-----------------|--------|-------------|----------------------------------------------|
| `page`          | int    | 1           | Page number (min 1)                          |
| `pageSize`      | int    | 10          | Items per page (1–100)                       |
| `status`        | string | —           | Filter: Pending, In Progress, Completed      |
| `sortBy`        | string | createdAt   | Sort field: createdAt, dueDate, status       |
| `sortDirection` | string | desc        | Sort direction: asc, desc                    |
| `search`        | string | —           | Search title and description (case-insensitive) |
| `tag`           | string | —           | Filter by tag                                |
| `dueDateFrom`   | date   | —           | Filter: due date on or after (YYYY-MM-DD)    |
| `dueDateTo`     | date   | —           | Filter: due date on or before (YYYY-MM-DD)   |

## Assumptions and Trade-offs

- **SQLite** is used for simplicity — no external database server to install or configure. The DB file is created automatically on first run.
- **JWT stored in localStorage** — sufficient for this scope. In a production app, HttpOnly cookies would be preferred to mitigate XSS risks.
- **Tags stored as a JSON string** in SQLite since it lacks native array types. Tag filtering uses string matching, which works well at this scale.
- **Inline styles** are used in the frontend for simplicity — no CSS framework dependency.
- **Auto-migration on startup** in development mode for convenience. In production, migrations would be applied as a separate deployment step.
- **JWT key in appsettings.json** is a development-only placeholder. In production, override it via environment variables or user secrets (`dotnet user-secrets`).
- **Ownership enforcement via 404** — when a user tries to access another user's task, the API returns 404 (not 403) to avoid leaking the existence of resources.

## Future Improvements

- Add refresh tokens for seamless session renewal
- Use HttpOnly cookies for JWT storage
- Add a CSS framework or design system (e.g., Tailwind, Radix)
- Add real-time updates with SignalR
- Add task categories and priority levels
- Add unit and integration test suites
- Add rate limiting and request throttling
- Deploy with Docker Compose for one-command startup
- **No refresh tokens** — the JWT expires after 60 minutes and the user must log in again.
