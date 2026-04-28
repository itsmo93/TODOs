import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TaskForm from '../TaskForm';
import { describe, it, expect, vi } from 'vitest';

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

vi.mock('../../../api/client', () => ({
  tasksApi: {
    create: vi.fn(),
    update: vi.fn(),
    list: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
  default: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
}));

function renderTaskForm(task?: TaskResponse) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const onClose = vi.fn();

  const result = render(
    <QueryClientProvider client={queryClient}>
      <TaskForm task={task} onClose={onClose} />
    </QueryClientProvider>,
  );

  return { ...result, onClose };
}

const existingTask: TaskResponse = {
  id: 1,
  title: 'Existing task',
  description: 'Some description',
  status: 'In Progress',
  dueDate: '2025-06-15',
  tags: ['work', 'urgent'],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

describe('TaskForm', () => {
  describe('Create mode', () => {
    it('renders "New Task" heading when no task is provided', () => {
      renderTaskForm();

      expect(screen.getByRole('heading', { name: /new task/i })).toBeInTheDocument();
    });

    it('renders empty form fields', () => {
      renderTaskForm();

      expect(screen.getByLabelText(/title/i)).toHaveValue('');
      expect(screen.getByLabelText(/description/i)).toHaveValue('');
      expect(screen.getByLabelText(/due date/i)).toHaveValue('');
      expect(screen.getByLabelText(/tags/i)).toHaveValue('');
    });

    it('does not render status field in create mode', () => {
      renderTaskForm();

      expect(screen.queryByLabelText(/status/i)).not.toBeInTheDocument();
    });

    it('renders Create button', () => {
      renderTaskForm();

      expect(screen.getByRole('button', { name: /create/i })).toBeInTheDocument();
    });

    it('renders Cancel button', () => {
      renderTaskForm();

      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('calls onClose when Cancel is clicked', async () => {
      const user = userEvent.setup();
      const { onClose } = renderTaskForm();

      await user.click(screen.getByRole('button', { name: /cancel/i }));

      expect(onClose).toHaveBeenCalled();
    });

    it('has required attribute on title input', () => {
      renderTaskForm();

      expect(screen.getByLabelText(/title/i)).toBeRequired();
    });

    it('has maxLength on title input', () => {
      renderTaskForm();

      expect(screen.getByLabelText(/title/i)).toHaveAttribute('maxLength', '200');
    });

    it('has maxLength on description textarea', () => {
      renderTaskForm();

      expect(screen.getByLabelText(/description/i)).toHaveAttribute('maxLength', '2000');
    });

    it('allows typing in all fields', async () => {
      const user = userEvent.setup();
      renderTaskForm();

      await user.type(screen.getByLabelText(/title/i), 'New task title');
      await user.type(screen.getByLabelText(/description/i), 'Task description');
      await user.type(screen.getByLabelText(/tags/i), 'tag1, tag2');

      expect(screen.getByLabelText(/title/i)).toHaveValue('New task title');
      expect(screen.getByLabelText(/description/i)).toHaveValue('Task description');
      expect(screen.getByLabelText(/tags/i)).toHaveValue('tag1, tag2');
    });
  });

  describe('Edit mode', () => {
    it('renders "Edit Task" heading when a task is provided', () => {
      renderTaskForm(existingTask);

      expect(screen.getByRole('heading', { name: /edit task/i })).toBeInTheDocument();
    });

    it('pre-fills form fields with task data', () => {
      renderTaskForm(existingTask);

      expect(screen.getByLabelText(/title/i)).toHaveValue('Existing task');
      expect(screen.getByLabelText(/description/i)).toHaveValue('Some description');
      expect(screen.getByLabelText(/due date/i)).toHaveValue('2025-06-15');
      expect(screen.getByLabelText(/tags/i)).toHaveValue('work, urgent');
    });

    it('renders status field in edit mode', () => {
      renderTaskForm(existingTask);

      expect(screen.getByLabelText(/status/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/status/i)).toHaveValue('In Progress');
    });

    it('renders Update button', () => {
      renderTaskForm(existingTask);

      expect(screen.getByRole('button', { name: /update/i })).toBeInTheDocument();
    });

    it('has all three status options', () => {
      renderTaskForm(existingTask);

      const statusSelect = screen.getByLabelText(/status/i);
      const options = statusSelect.querySelectorAll('option');
      const values = Array.from(options).map((o) => o.value);

      expect(values).toEqual(['Pending', 'In Progress', 'Completed']);
    });

    it('allows changing the status', async () => {
      const user = userEvent.setup();
      renderTaskForm(existingTask);

      await user.selectOptions(screen.getByLabelText(/status/i), 'Completed');

      expect(screen.getByLabelText(/status/i)).toHaveValue('Completed');
    });
  });
});
