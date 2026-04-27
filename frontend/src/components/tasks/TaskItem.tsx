import { useState } from 'react';
import type { TaskResponse } from '../../types';

interface TaskItemProps {
  task: TaskResponse;
  onEdit: (task: TaskResponse) => void;
  onDelete: (taskId: number) => void;
  deleteError?: string | null;
}

const statusColors: Record<string, { bg: string; color: string }> = {
  Pending: { bg: '#fef3c7', color: '#92400e' },
  'In Progress': { bg: '#dbeafe', color: '#1e40af' },
  Completed: { bg: '#d1fae5', color: '#065f46' },
};

export default function TaskItem({ task, onEdit, onDelete, deleteError }: TaskItemProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const badge = statusColors[task.status] ?? { bg: '#f3f4f6', color: '#374151' };

  const handleDeleteClick = () => {
    setShowConfirm(true);
  };

  const handleConfirmDelete = () => {
    setShowConfirm(false);
    onDelete(task.id);
  };

  const handleCancelDelete = () => {
    setShowConfirm(false);
  };

  return (
    <li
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
            onClick={handleDeleteClick}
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

      {showConfirm && (
        <div
          role="alert"
          style={{
            marginTop: 8,
            padding: '8px 12px',
            background: '#fef2f2',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 13,
          }}
        >
          <span style={{ color: '#991b1b' }}>Delete this task?</span>
          <button
            onClick={handleConfirmDelete}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: 'none',
              background: '#dc2626',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Confirm
          </button>
          <button
            onClick={handleCancelDelete}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: '1px solid #d1d5db',
              background: '#fff',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {deleteError && (
        <div
          role="alert"
          style={{
            marginTop: 8,
            padding: '6px 12px',
            background: '#fef2f2',
            borderRadius: 6,
            color: '#dc2626',
            fontSize: 13,
          }}
        >
          {deleteError}
        </div>
      )}
    </li>
  );
}
