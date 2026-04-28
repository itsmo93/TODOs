import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskItem from '../TaskItem';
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

const sampleTask: TaskResponse = {
  id: 1,
  title: 'Buy groceries',
  description: 'Milk and eggs',
  status: 'Pending',
  dueDate: '2025-06-01',
  tags: ['shopping', 'urgent'],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

const minimalTask: TaskResponse = {
  id: 2,
  title: 'Simple task',
  description: null,
  status: 'Completed',
  dueDate: null,
  tags: [],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

describe('TaskItem', () => {
  it('renders the task title and status badge', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('Buy groceries')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('renders description when present', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
  });

  it('does not render description when null', () => {
    render(<TaskItem task={minimalTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.queryByText('Milk and eggs')).not.toBeInTheDocument();
  });

  it('renders due date when present', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('Due: 2025-06-01')).toBeInTheDocument();
  });

  it('does not render due date when null', () => {
    render(<TaskItem task={minimalTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.queryByText(/due:/i)).not.toBeInTheDocument();
  });

  it('renders tags as badges', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('shopping')).toBeInTheDocument();
    expect(screen.getByText('urgent')).toBeInTheDocument();
  });

  it('does not render tags when empty', () => {
    render(<TaskItem task={minimalTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.queryByText('shopping')).not.toBeInTheDocument();
  });

  it('renders Edit and Delete buttons with accessible labels', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByRole('button', { name: /edit buy groceries/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete buy groceries/i })).toBeInTheDocument();
  });

  it('calls onEdit with the task when Edit is clicked', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<TaskItem task={sampleTask} onEdit={onEdit} onDelete={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /edit buy groceries/i }));

    expect(onEdit).toHaveBeenCalledWith(sampleTask);
  });

  it('shows confirmation dialog when Delete is clicked', async () => {
    const user = userEvent.setup();
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /delete buy groceries/i }));

    expect(screen.getByText(/delete this task\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('calls onDelete with task id when Confirm is clicked', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={onDelete} />);

    await user.click(screen.getByRole('button', { name: /delete buy groceries/i }));
    await user.click(screen.getByRole('button', { name: /confirm/i }));

    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('hides confirmation dialog when Cancel is clicked', async () => {
    const user = userEvent.setup();
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /delete buy groceries/i }));
    expect(screen.getByText(/delete this task\?/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByText(/delete this task\?/i)).not.toBeInTheDocument();
  });

  it('does not call onDelete when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={onDelete} />);

    await user.click(screen.getByRole('button', { name: /delete buy groceries/i }));
    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onDelete).not.toHaveBeenCalled();
  });

  it('renders delete error when provided', () => {
    render(
      <TaskItem
        task={sampleTask}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        deleteError="Failed to delete task"
      />,
    );

    expect(screen.getByText('Failed to delete task')).toBeInTheDocument();
  });

  it('does not render delete error when not provided', () => {
    render(<TaskItem task={sampleTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.queryByText(/failed to delete/i)).not.toBeInTheDocument();
  });

  it('applies correct badge class for In Progress status', () => {
    const inProgressTask = { ...sampleTask, status: 'In Progress' };
    render(<TaskItem task={inProgressTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    const badge = screen.getByText('In Progress');
    expect(badge).toHaveClass('bg-info');
  });

  it('applies correct badge class for Completed status', () => {
    render(<TaskItem task={minimalTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    const badge = screen.getByText('Completed');
    expect(badge).toHaveClass('bg-success');
  });

  it('applies fallback badge class for unknown status', () => {
    const unknownTask = { ...sampleTask, status: 'Unknown' };
    render(<TaskItem task={unknownTask} onEdit={vi.fn()} onDelete={vi.fn()} />);

    const badge = screen.getByText('Unknown');
    expect(badge).toHaveClass('bg-secondary');
  });
});
