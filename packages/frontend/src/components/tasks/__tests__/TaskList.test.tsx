import { render, screen } from '@testing-library/react';
import TaskList from '../TaskList';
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

const noop = vi.fn();

const sampleTask: TaskResponse = {
  id: 1,
  title: 'Buy groceries',
  description: 'Milk and eggs',
  status: 'Pending',
  dueDate: '2025-06-01',
  tags: ['shopping'],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

describe('TaskList', () => {
  it('shows a loading spinner when loading', () => {
    render(
      <TaskList tasks={[]} isLoading={true} isError={false} error={null} onRetry={noop} onEdit={noop} onDelete={noop} />,
    );

    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
  });

  it('shows an error message with retry button on error', () => {
    render(
      <TaskList
        tasks={[]}
        isLoading={false}
        isError={true}
        error={new Error('Network failure')}
        onRetry={noop}
        onEdit={noop}
        onDelete={noop}
      />,
    );

    expect(screen.getByText(/network failure/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('shows an empty state when there are no tasks', () => {
    render(
      <TaskList tasks={[]} isLoading={false} isError={false} error={null} onRetry={noop} onEdit={noop} onDelete={noop} />,
    );

    expect(screen.getByText(/no tasks found/i)).toBeInTheDocument();
  });

  it('renders task items when tasks are provided', () => {
    render(
      <TaskList
        tasks={[sampleTask]}
        isLoading={false}
        isError={false}
        error={null}
        onRetry={noop}
        onEdit={noop}
        onDelete={noop}
      />,
    );

    expect(screen.getByText('Buy groceries')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
  });
});
