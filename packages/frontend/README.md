# Todos App — Frontend

A React 19 single-page application for task management, built with TypeScript, Vite, and TanStack React Query. Uses Bootstrap 5 for styling and the `@todos/sdk` package for shared types and API client factories. Communicates with the TodosApi backend via JWT-authenticated REST calls.

## Project Structure

```
packages/frontend/
├── src/
│   ├── api/
│   │   └── client.ts              # Axios instance with auth interceptors + SDK-based API exports
│   ├── components/
│   │   ├── auth/
│   │   │   ├── AuthGuard.tsx      # Redirects unauthenticated users to /login
│   │   │   ├── LoginForm.tsx      # Login form with client + server validation
│   │   │   ├── RegisterForm.tsx   # Registration form with field-level errors
│   │   │   └── __tests__/
│   │   │       ├── AuthGuard.test.tsx
│   │   │       ├── LoginForm.test.tsx
│   │   │       └── RegisterForm.test.tsx
│   │   └── tasks/
│   │       ├── TaskList.tsx       # Renders task list with loading/error/empty states
│   │       ├── TaskItem.tsx       # Single task row with edit/delete + confirmation
│   │       ├── TaskForm.tsx       # Create/edit form in a modal
│   │       ├── TaskFilters.tsx    # Search, status, date range, tag, sort controls
│   │       ├── Pagination.tsx     # Previous/next page navigation
│   │       └── __tests__/
│   │           ├── Pagination.test.tsx
│   │           ├── TaskFilters.test.tsx
│   │           ├── TaskForm.test.tsx
│   │           ├── TaskItem.test.tsx
│   │           └── TaskList.test.tsx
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
│   ├── test/
│   │   └── setup.ts               # Vitest setup: jest-dom matchers + localStorage mock
│   ├── assets/                    # Static images (hero, logos)
│   ├── App.tsx                    # Root component: providers + routing
│   ├── App.css                    # Scaffold styles (unused by task management UI)
│   ├── index.css                  # Global styles, CSS variables (scaffold base)
│   ├── main.tsx                   # Entry point: StrictMode + Bootstrap CSS import
│   └── vite-env.d.ts             # Vite client type declarations
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── index.html                     # HTML shell
├── vite.config.ts                 # Vite config with API proxy + Vitest test config
├── tsconfig.json                  # TypeScript project references
├── tsconfig.app.json              # App-level TS config (strict, no unused vars)
├── tsconfig.node.json             # Node-level TS config (for vite.config.ts)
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
2. `useLogin`/`useRegister` hook calls the API via `authApi` (created by `@todos/sdk`'s `createAuthApi`)
3. On success, the JWT token is stored in `localStorage` and set in auth context
4. `AuthProvider` reads the token from `localStorage` on mount (persists across refreshes)
5. The Axios client (`api/client.ts`) attaches `Authorization: Bearer <token>` to every request via a request interceptor
6. A response interceptor catches 401 errors, clears the token, and dispatches an `auth:logout` custom event
7. `AuthProvider` listens for `auth:logout` events and resets the token state, which triggers `AuthGuard` to redirect to `/login`

## Data Fetching

All server state is managed through TanStack React Query:

- **Queries** (`useTasks`, `useTask`): fetch task data with automatic caching, refetching, and stale-while-revalidate
- **Mutations** (`useCreateTask`, `useUpdateTask`, `useDeleteTask`, `useLogin`, `useRegister`): modify data and invalidate the `['tasks']` query key on success to trigger a refetch

The `QueryClient` is created in `App.tsx` with default settings.

## API Client and SDK

`api/client.ts` creates a shared Axios instance and uses `@todos/sdk` to build typed API modules:

```typescript
import { createAuthApi, createTasksApi } from '@todos/sdk';

const apiClient = axios.create({ baseURL: '/api' });
// ... interceptors ...

export const authApi = createAuthApi(apiClient);
export const tasksApi = createTasksApi(apiClient);
```

- Base URL: `/api` (relative — proxied in both dev and production)
- Request interceptor: injects the JWT token from `localStorage`
- Response interceptor: on 401 (outside auth pages), clears the token and dispatches `auth:logout`
- All TypeScript types (`LoginRequest`, `TaskResponse`, `TaskListParams`, etc.) are imported from `@todos/sdk`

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

The app uses Bootstrap 5 for all UI styling. Bootstrap CSS is imported globally in `main.tsx`:

```typescript
import 'bootstrap/dist/css/bootstrap.min.css'
```

Components use Bootstrap utility classes (`d-flex`, `btn`, `card`, `form-control`, etc.) throughout — no CSS modules or utility-first framework beyond Bootstrap.

`index.css` and `App.css` contain leftover Vite scaffold styles (CSS variables, hero layout) that are not used by the task management UI.

## Testing

Unit tests use Vitest with React Testing Library and jsdom:

- Test runner: Vitest (configured in `vite.config.ts`)
- DOM environment: jsdom
- Assertions: `@testing-library/jest-dom` matchers (loaded in `src/test/setup.ts`)
- `localStorage` mock provided in the test setup file

Existing test files:
- `src/components/auth/__tests__/AuthGuard.test.tsx`
- `src/components/auth/__tests__/LoginForm.test.tsx`
- `src/components/auth/__tests__/RegisterForm.test.tsx`
- `src/components/tasks/__tests__/Pagination.test.tsx`
- `src/components/tasks/__tests__/TaskFilters.test.tsx`
- `src/components/tasks/__tests__/TaskForm.test.tsx`
- `src/components/tasks/__tests__/TaskItem.test.tsx`
- `src/components/tasks/__tests__/TaskList.test.tsx`

Coverage is enforced via V8 with thresholds (60% statements/branches/lines, 55% functions) configured in `vite.config.ts`. The `build` script runs tests with `--coverage`, so builds fail if coverage drops below the thresholds.

## Linting

ESLint is configured with the flat config format (`eslint.config.js`):
- `@eslint/js` recommended rules
- `typescript-eslint` recommended rules
- `eslint-plugin-react-hooks` — enforces Rules of Hooks
- `eslint-plugin-react-refresh` — ensures files export only components (for Vite HMR)

TypeScript is configured in strict mode with `noUnusedLocals` and `noUnusedParameters` enabled.

## Docker

The Dockerfile has three stages:

| Stage     | Base Image            | Purpose                                |
|-----------|-----------------------|----------------------------------------|
| `dev`     | `node:22-alpine`      | Development server with HMR            |
| `build`   | (extends `dev`)       | `npm run build` (ESLint + tsc + tests + Vite) |
| `runtime` | `nginx:alpine`        | Serves static files + proxies API      |

The `dev` stage copies the pre-built `@todos/sdk` package from the SDK Docker image (passed as a build context) and rewrites the dependency path before running `npm ci`.

### Nginx Configuration

In production, nginx serves the built SPA and proxies API calls:
- `/api/*` → `http://backend:5079` (reverse proxy to the .NET backend)
- `/*` → `index.html` (SPA fallback for client-side routing)

## Scripts

From the frontend package:

| Script          | Command                                    | Description                          |
|-----------------|--------------------------------------------|--------------------------------------|
| `npm run dev`   | `vite`                                     | Dev server with HMR                  |
| `npm run build` | `eslint . && tsc -b && vitest --run --coverage && vite build` | Lint + type check + test with coverage + bundle |
| `npm run lint`  | `eslint .`                                 | Run ESLint only                      |
| `npm run test`  | `vitest --run`                             | Run unit tests (single run)          |
| `npm run test:coverage` | `vitest --run --coverage`            | Run unit tests with V8 coverage      |
| `npm run preview` | `vite preview`                           | Preview production build             |

From the monorepo root:

| Script              | Description                                    |
|---------------------|------------------------------------------------|
| `npm run dev:build` | Build SDK + dev Docker images                  |
| `npm run dev:start` | Start dev environment (frontend + backend)     |
| `npm run prod:build`| Build SDK + production Docker images           |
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
| `bootstrap`                | ^5.3.8   | CSS framework                        |
| `@todos/sdk`               | file:../sdk | Shared types and API client factories |

### Development

| Package                              | Version  | Purpose                              |
|--------------------------------------|----------|--------------------------------------|
| `typescript`                         | ~6.0.2   | Type checking                        |
| `vite`                               | ^8.0.10  | Build tool and dev server            |
| `@vitejs/plugin-react`               | ^6.0.1   | React Fast Refresh for Vite          |
| `vitest`                             | ^4.1.5   | Test runner                          |
| `@vitest/coverage-v8`                | ^4.1.5   | V8 code coverage provider            |
| `jsdom`                              | ^29.1.0  | DOM environment for tests            |
| `@testing-library/react`             | ^16.3.2  | React component testing utilities    |
| `@testing-library/jest-dom`          | ^6.9.1   | Custom DOM matchers for tests        |
| `@testing-library/user-event`        | ^14.6.1  | User interaction simulation          |
| `eslint`                             | ^10.2.1  | Linting                              |
| `@eslint/js`                         | ^10.0.1  | ESLint recommended rules             |
| `typescript-eslint`                  | ^8.58.2  | TypeScript ESLint rules              |
| `eslint-plugin-react-hooks`          | ^7.1.1   | React Hooks linting                  |
| `eslint-plugin-react-refresh`        | ^0.5.2   | Fast Refresh compatibility checks    |
| `globals`                            | ^17.5.0  | Global variable definitions for ESLint |
| `@types/react`                       | ^19.2.14 | React type definitions               |
| `@types/react-dom`                   | ^19.2.3  | ReactDOM type definitions            |
| `@types/node`                        | ^24.12.2 | Node.js type definitions             |
