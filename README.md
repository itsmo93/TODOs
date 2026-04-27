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

## Project Structure

```
packages/
  frontend/    React + Vite app
  backend/     .NET 8 Web API
  integ-tests/ Integration tests (.NET, xUnit)
docs/          Project documentation
```

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/) (includes npm)
- [Docker](https://www.docker.com/) (optional, for containerized setup)

## Getting Started

### Option A: Local Development

From the repo root:

```bash
npm install
```

Run both frontend and backend:

```bash
npm run dev
```

Or run them individually:

```bash
npm run dev:backend    # .NET API at http://localhost:5079
npm run dev:frontend   # Vite dev server at http://localhost:5173
```

- Swagger UI: http://localhost:5079/swagger (development mode)
- Database migrations are applied automatically on startup
- Vite dev server proxies `/api` requests to the backend

### Option B: Docker

```bash
npm run docker:up
```

- Backend: http://localhost:5079
- Frontend: http://localhost:8080

To stop:

```bash
npm run docker:down
```

## Available Scripts

| Script             | Description                              |
|--------------------|------------------------------------------|
| `npm run dev`      | Start backend + frontend concurrently    |
| `npm run dev:frontend`  | Start frontend only                 |
| `npm run dev:backend`   | Start backend only                  |
| `npm run build:frontend`| Build frontend for production       |
| `npm run build:backend` | Build backend                       |
| `npm run lint`          | Lint frontend code                  |
| `npm run test:integ`    | Run integration tests               |
| `npm run docker:up`     | Start all services via Docker       |
| `npm run docker:down`   | Stop Docker services                |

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
| `pageSize`      | int    | 10          | Items per page (1-100)                       |
| `status`        | string | —           | Filter: Pending, In Progress, Completed      |
| `sortBy`        | string | createdAt   | Sort field: createdAt, dueDate, status       |
| `sortDirection` | string | desc        | Sort direction: asc, desc                    |
| `search`        | string | —           | Search title and description                 |
| `tag`           | string | —           | Filter by tag                                |
| `dueDateFrom`   | date   | —           | Due date on or after (YYYY-MM-DD)            |
| `dueDateTo`     | date   | —           | Due date on or before (YYYY-MM-DD)           |
