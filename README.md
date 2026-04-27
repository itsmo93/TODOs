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

- [Node.js 18+](https://nodejs.org/) (npm only — used as task runner)
- [Docker](https://www.docker.com/) (all builds and runtime)

No other local dependencies needed. No .NET SDK, no global toolchains.

## Getting Started

### Development (with hot reload)

```bash
npm run dev
```

- Frontend (Vite dev server): http://localhost:5173
- Backend API: http://localhost:5079
- Swagger UI: http://localhost:5079/swagger

Stop with:

```bash
npm run dev:stop
```

### Production build

```bash
npm run start
```

- Frontend (nginx): http://localhost:8080
- Backend API: http://localhost:5079

Stop with:

```bash
npm run stop
```

### Run integration tests

```bash
npm run test:integ
```

### Clean up (remove images + volumes)

```bash
npm run clean
```

## Available Scripts

| Script             | Description                                    |
|--------------------|------------------------------------------------|
| `npm run dev`      | Start dev environment with hot reload (Docker) |
| `npm run dev:stop` | Stop dev environment                           |
| `npm run build`    | Build production Docker images                 |
| `npm run start`    | Start production containers                    |
| `npm run stop`     | Stop production containers                     |
| `npm run test:integ` | Run integration tests in Docker              |
| `npm run clean`    | Remove all containers, images, and volumes     |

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
