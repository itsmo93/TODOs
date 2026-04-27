# Todos App — Frontend

A React 19 single-page application for task management, built with TypeScript, Vite, and TanStack React Query. Communicates with the TodosApi backend via JWT-authenticated REST calls.

## Project Structure

```
packages/frontend/
├── src/
│   ├── api/
│   │   ├── client.ts              # Axios instance with auth interceptors
│   │   ├── auth.ts                # register(), login()
│   │   └── tasks.ts               # getTasks(), getTask(), createTask(), updateTask(), deleteTask()
│   ├── components/
│   │   ├── auth/
│   │   │   ├── AuthGuard.tsx      # Redirects unauthenticated users to /login
│   │   │   ├── LoginForm.tsx      # Login form with client + server validation
│   │   │   └── RegisterForm.tsx   # Registration form with field-level errors
│   │   └── tasks/
│   │       ├── TaskList.tsx       # Renders task list with loading/error/empty states
│   │       ├── TaskItem.tsx       # Single task row with edit/delete + confirmation
│   │       ├── TaskForm.tsx       # Create/edit form in a modal
│   │       ├── TaskFilters.tsx    # Search, status, date range, tag, sort controls
│   │       └── Pagination.tsx     # Previous/next page navigation
│   ├── context/
│   │   ├── AuthContextDef.ts     # AuthContext creation + AuthContextType interface
│   │   ├── AuthContext.tsx        # AuthProvider component (localStorage-backed state)
│   │   └── useAuthContext.ts      # Hook to consume auth context
│   ├── hooks/
│   │   ├── useAuth.ts            # useLogin(), useRegister(), useLogout() mutations
│   │   ├── useTasks.ts           # useTasks(), useTask() queries
│   │   └── useTaskMutations.ts   # useCreateTask(), useUpdateTask(), useDeleteTask()
│   ├── pages/
│   │   ├── LoginPage.tsx          # Login route wrapper
│   │   ├── RegisterPage.tsx       # Register route wrapper
│   │   └── TasksPage.tsx          # Main task management page (filters + list + form modal)
│   ├── types/
│   │   └── index.ts               # All TypeScript interfaces (API types, params, responses)
│   ├── assets/                    # Static images (hero, logos)
│   ├── App.tsx                    # Root component: providers + routing
│   ├── App.css                    # Component-level styles
│   ├── index.css                  # Global styles, CSS variables, dark mode
│   └── main.tsx                   # Entry point: StrictMode + createRoot
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── index.html                     # HTML shell
├── vite.config.ts                 # Vite config with API proxy
├── tsconfig.json                  # TypeScript project references
├── tsconfig.app.json              # App-level TS config (strict, no unused vars)
├── eslint.config.js               # ESLint flat config
├── package.json                   # Dependencies and scripts
├── Dockerfile                     # Multi-stage: dev → build → nginx
└── nginx.conf                     # Production reverse proxy config
```

## Routing

| Path         | Component      | Auth Required | Description          |
|--------------|----------------|---------------|----------------------|
| `/login`     | LoginPage      | No            | Login form           |
| `/register`  | RegisterPage   | No            | Registration form    |
| `/`          | TasksPage      | Yes           | Task management      |
| `*`          | —              | —             | Redirects to `/`     |

Protected routes are wrapped in `AuthGuard`, which checks `isAuthenticated` from the auth context and redirects to `/login` if the user has no token.

## Authentication Flow

1. User submits login/register form
2. `useLogin`/`useRegister` hook calls the API via `api/auth.ts`
3. On success, the JWT token is stored in `localStorage` and set in auth context
4. `AuthProvider` reads the token from `localStorage` on mount (persists across refreshes)
5. The Axios client (`api/client.ts`) attaches `Authorization: Bearer <token>` to every request via a request interceptor
6. A response interceptor catches 401 errors, clears the token, and redirects to `/login`

## Data Fetching

All server state is managed through TanStack React Query:

- **Queries** (`useTasks`, `useTask`): fetch task data with automatic caching, refetching, and stale-while-revalidate
- **Mutations** (`useCreateTask`, `useUpdateTask`, `useDeleteTask`, `useLogin`, `useRegister`): modify data and invalidate the `['tasks']` query key on success to trigger a refetch

The `QueryClient` is created in `App.tsx` with default settings.

## API Client

`api/client.ts` creates a shared Axios instance:
- Base URL: `/api` (relative — proxied in both dev and production)
- Request interceptor: injects the JWT token from `localStorage`
- Response interceptor: on 401, clears the token and redirects to `/login`

Individual API modules (`api/auth.ts`, `api/tasks.ts`) use this client and return typed responses.

## Component Architecture

```
App
├── QueryClientProvider
│   └── AuthProvider
│       └── BrowserRouter
│           ├── /login → LoginPage → LoginForm
│           ├── /register → RegisterPage → RegisterForm
│           └── / → AuthGuard → TasksPage
│                                  ├── TaskFilters
│                                  ├── TaskList → TaskItem[]
│                                  ├── Pagination
│                                  └── TaskForm (modal)
```

- **Pages** are thin wrappers that compose components
- **TasksPage** owns the filter/pagination state and orchestrates the task list, filters, and form modal
- **TaskForm** handles both create and edit modes based on whether a `task` prop is passed
- **TaskItem** includes inline delete confirmation

## Styling

- CSS variables defined in `index.css` for theming
- Automatic dark mode via `@media (prefers-color-scheme: dark)`
- Components use inline styles (no CSS modules or utility framework)
- Responsive breakpoints at 1024px

Key CSS variables:
```css
--accent: #aa3bff       /* Primary action color */
--bg: #fff              /* Background */
--text: #6b6375         /* Body text */
--text-h: #08060d       /* Headings */
--border: #e5e4e7       /* Borders */
```

## Linting

ESLint is configured with the flat config format (`eslint.config.js`):
- `@eslint/js` recommended rules
- `typescript-eslint` recommended rules
- `eslint-plugin-react-hooks` — enforces Rules of Hooks
- `eslint-plugin-react-refresh` — ensures files export only components (for Vite HMR)

Linting runs as part of the build pipeline:
```bash
eslint . && tsc -b && vite build
```

TypeScript is configured in strict mode with `noUnusedLocals` and `noUnusedParameters` enabled.

## Docker

The Dockerfile has three stages:

| Stage     | Base Image            | Purpose                                |
|-----------|-----------------------|----------------------------------------|
| `dev`     | `node:22-alpine`      | Development server with HMR            |
| `build`   | (extends `dev`)       | `npm run build` (ESLint + tsc + Vite)  |
| `runtime` | `nginx:alpine`        | Serves static files + proxies API      |

### Nginx Configuration

In production, nginx serves the built SPA and proxies API calls:
- `/api/*` → `http://backend:5079` (reverse proxy to the .NET backend)
- `/*` → `index.html` (SPA fallback for client-side routing)

## Scripts

From the frontend package:

| Script          | Command                          | Description                    |
|-----------------|----------------------------------|--------------------------------|
| `npm run dev`   | `vite`                           | Dev server with HMR            |
| `npm run build` | `eslint . && tsc -b && vite build` | Lint + type check + bundle  |
| `npm run lint`  | `eslint .`                       | Run ESLint only                |
| `npm run preview` | `vite preview`                 | Preview production build       |

From the monorepo root:

| Script              | Description                                    |
|---------------------|------------------------------------------------|
| `npm run dev:start` | Start dev environment (frontend + backend)     |
| `npm run prod:build`| Build production Docker images                 |
| `npm run prod:start`| Start production environment                   |

## Environment Variables

| Variable        | Default                  | Description                          |
|-----------------|--------------------------|--------------------------------------|
| `VITE_API_URL`  | `http://localhost:5079`  | Backend URL for Vite dev proxy       |

In Docker dev mode, this is set to `http://backend:5079` via `docker-compose.dev.yml`.

## Dependencies

### Runtime

| Package                    | Version  | Purpose                              |
|----------------------------|----------|--------------------------------------|
| `react`                    | ^19.2.5  | UI library                           |
| `react-dom`                | ^19.2.5  | DOM renderer                         |
| `react-router-dom`         | ^7.14.2  | Client-side routing                  |
| `@tanstack/react-query`    | ^5.100.5 | Server state management              |
| `axios`                    | ^1.15.2  | HTTP client                          |

### Development

| Package                    | Version  | Purpose                              |
|----------------------------|----------|--------------------------------------|
| `typescript`               | ~6.0.2   | Type checking                        |
| `vite`                     | ^8.0.10  | Build tool and dev server            |
| `@vitejs/plugin-react`     | ^6.0.1   | React Fast Refresh for Vite          |
| `eslint`                   | ^10.2.1  | Linting                              |
| `typescript-eslint`        | ^8.58.2  | TypeScript ESLint rules              |
| `eslint-plugin-react-hooks`| ^7.1.1   | React Hooks linting                  |
| `eslint-plugin-react-refresh`| ^0.5.2 | Fast Refresh compatibility checks    |

## Type Definitions

All shared types live in `src/types/index.ts`:

```typescript
AuthResponse        // { token, email }
LoginRequest        // { email, password }
RegisterRequest     // { email, password }
TaskResponse        // { id, title, description, status, dueDate, tags, createdAt, updatedAt }
CreateTaskRequest   // { title, description?, dueDate?, tags? }
UpdateTaskRequest   // { title, description?, status, dueDate?, tags? }
TaskListParams      // { page?, pageSize?, status?, sortBy?, sortDirection?, search?, tag?, dueDateFrom?, dueDateTo? }
PagedResponse<T>    // { items, page, pageSize, totalCount }
ErrorResponse       // { statusCode, message, errors }
```
