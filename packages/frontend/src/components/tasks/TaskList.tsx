import type { TaskResponse } from '../../types';
import TaskItem from './TaskItem';

interface TaskListProps {
  tasks: TaskResponse[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  onRetry: () => void;
  onEdit: (task: TaskResponse) => void;
  onDelete: (taskId: number) => void;
  deleteErrors?: Record<number, string>;
}

export default function TaskList({ tasks, isLoading, isError, error, onRetry, onEdit, onDelete, deleteErrors }: TaskListProps) {
  if (isLoading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" aria-label="Loading tasks">
          <span className="visually-hidden">Loading…</span>
        </div>
        <p className="text-muted mt-3">Loading tasks…</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-5" role="alert">
        <p className="text-danger mb-3">{error?.message ?? 'Failed to load tasks.'}</p>
        <button className="btn btn-outline-danger" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-5 text-muted">
        <p>No tasks found.</p>
      </div>
    );
  }

  return (
    <ul className="list-group list-group-flush">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onEdit={onEdit}
          onDelete={onDelete}
          deleteError={deleteErrors?.[task.id]}
        />
      ))}
    </ul>
  );
}
