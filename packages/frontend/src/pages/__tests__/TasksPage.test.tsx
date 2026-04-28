import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '../../context/AuthContextDef';
import TasksPage from '../TasksPage';
import { describe, it, expect, vi, beforeEach } from 'vitest';

interface TaskResponse {
  id: number;
  title: string;
  description: string | null;
  status: string;
  dueDate: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

const mockList = vi.fn();
const mockDelete = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock('../../api/client', () => ({
  tasksApi: {
    list: (...args: unknown[]) => mockList(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    get: vi.fn(),
  },
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
  default: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
}));

const sampleTask: TaskResponse = {
  id: 1,
  title: 'Test task',
  description: 'A test task',
  status: 'Pending',
  dueDate: '2025-06-01',
  tags: ['test'],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

const pagedResponse: PagedResponse<TaskResponse> = {
  items: [sampleTask],
  page: 1,
  pageSize: 10,
  totalCount: 1,
};

function renderTasksPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const authValue = {
    token: 'test-token',
    login: vi.fn(),
    logout: vi.fn(),
    isAuthenticated: true,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <TasksPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe('TasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockList.mockResolvedValue(pagedResponse);
  });

  it('renders the page heading', () => {
    renderTasksPage();

    expect(screen.getByRole('heading', { name: /my tasks/i })).toBeInTheDocument();
  });

  it('renders New Task and Logout buttons', () => {
    renderTasksPage();

    expect(screen.getByRole('button', { name: /new task/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    mockList.mockReturnValue(new Promise(() => {})); // never resolves
    renderTasksPage();

    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
  });

  it('renders tasks after loading', async () => {
    renderTasksPage();

    expect(await screen.findByText('Test task')).toBeInTheDocument();
  });

  it('renders filter controls', async () => {
    renderTasksPage();

    await screen.findByText('Test task');

    expect(screen.getByLabelText(/search tasks/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/filter by status/i)).toBeInTheDocument();
  });

  it('opens task form modal when New Task is clicked', async () => {
    const user = userEvent.setup();
    renderTasksPage();

    await screen.findByText('Test task');
    await user.click(screen.getByRole('button', { name: /new task/i }));

    expect(screen.getByRole('heading', { name: /new task/i })).toBeInTheDocument();
  });

  it('opens edit form when Edit button is clicked on a task', async () => {
    const user = userEvent.setup();
    renderTasksPage();

    await screen.findByText('Test task');
    await user.click(screen.getByRole('button', { name: /edit test task/i }));

    expect(screen.getByRole('heading', { name: /edit task/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/title/i)).toHaveValue('Test task');
  });

  it('shows error state when API fails', async () => {
    mockList.mockRejectedValue(new Error('Network failure'));
    renderTasksPage();

    expect(await screen.findByText(/network failure/i, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
