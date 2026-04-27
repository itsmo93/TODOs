import type { TaskResponse } from '../../types';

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

const statusColors: Record<string, { bg: string; color: string }> = {
  Pending: { bg: '#fef3c7', color: '#92400e' },
  'In Progress': { bg: '#dbeafe', color: '#1e40af' },
  Completed: { bg: '#d1fae5', color: '#065f46' },
};

export default function TaskList({ tasks, isLoading, isError, error, onRetry, onEdit, onDelete, deleteErrors }: TaskListProps) {
  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <div
          role="status"
          aria-label="Loading tasks"
          style={{
            display: 'inline-block',
            width: 32,
            height: 32,
            border: '3px solid #e5e7eb',
            borderTopColor: 'var(--accent, #3b82f6)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <p style={{ marginTop: 12, color: '#6b7280' }}>Loading tasks…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" style={{ textAlign: 'center', padding: 40 }}>
        <p style={{ color: '#dc2626', marginBottom: 12 }}>
          {error?.message ?? 'Failed to load tasks.'}
        </p>
        <button
          onClick={onRetry}
          style={{
            padding: '8px 20px',
            borderRadius: 6,
            border: '1px solid #dc2626',
            background: '#fff',
            color: '#dc2626',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
        <p>No tasks found.</p>
      </div>
    );
  }

  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {tasks.map((task) => {
        const badge = statusColors[task.status] ?? { bg: '#f3f4f6', color: '#374151' };
        return (
          <li
            key={task.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '12px 16px',
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600 }}>{task.title}</span>
                <span
                  style={{
                    fontSize: 12,
                    padding: '2px 8px',
                    borderRadius: 9999,
                    background: badge.bg,
                    color: badge.color,
                    fontWeight: 500,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {task.status}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, fontSize: 13, color: '#6b7280' }}>
                {task.dueDate && <span>Due: {task.dueDate}</span>}
                {task.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {task.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: 11,
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: '#f3f4f6',
                          color: '#374151',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginLeft: 12, flexShrink: 0 }}>
              <button
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--border, #d1d5db)',
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(task.id)}
                aria-label={`Delete ${task.title}`}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid #fca5a5',
                  background: '#fff',
                  color: '#dc2626',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                Delete
              </button>
            </div>
            </div>

            {deleteErrors?.[task.id] && (
              <div role="alert" style={{ marginTop: 8, padding: '6px 12px', background: '#fef2f2', borderRadius: 6, color: '#dc2626', fontSize: 13 }}>
                {deleteErrors[task.id]}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
