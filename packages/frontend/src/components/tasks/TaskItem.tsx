import { useState } from 'react';
import type { TaskResponse } from '../../types';

interface TaskItemProps {
  task: TaskResponse;
  onEdit: (task: TaskResponse) => void;
  onDelete: (taskId: number) => void;
  deleteError?: string | null;
}

const statusBadge: Record<string, string> = {
  Pending: 'bg-warning text-dark',
  'In Progress': 'bg-info text-dark',
  Completed: 'bg-success',
};

export default function TaskItem({ task, onEdit, onDelete, deleteError }: TaskItemProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDeleteClick = () => setShowConfirm(true);
  const handleConfirmDelete = () => { setShowConfirm(false); onDelete(task.id); };
  const handleCancelDelete = () => setShowConfirm(false);

  return (
    <li className="list-group-item">
      <div className="d-flex align-items-center justify-content-between">
        <div className="flex-grow-1 me-3" style={{ minWidth: 0 }}>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fw-semibold">{task.title}</span>
            <span className={`badge ${statusBadge[task.status] ?? 'bg-secondary'}`}>
              {task.status}
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 mt-1 small text-muted flex-wrap">
            {task.description && (
              <span className="text-truncate" style={{ maxWidth: 400 }} title={task.description}>
                {task.description}
              </span>
            )}
            {task.dueDate && <span>Due: {task.dueDate}</span>}
            {task.tags.length > 0 && task.tags.map((tag) => (
              <span key={tag} className="badge bg-light text-dark border">{tag}</span>
            ))}
          </div>
        </div>

        <div className="d-flex gap-2 flex-shrink-0">
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
          >
            Edit
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={handleDeleteClick}
            aria-label={`Delete ${task.title}`}
          >
            Delete
          </button>
        </div>
      </div>

      {showConfirm && (
        <div className="alert alert-warning d-flex align-items-center gap-2 mt-2 mb-0 py-2" role="alert">
          <span>Delete this task?</span>
          <button className="btn btn-danger btn-sm" onClick={handleConfirmDelete}>Confirm</button>
          <button className="btn btn-outline-secondary btn-sm" onClick={handleCancelDelete}>Cancel</button>
        </div>
      )}

      {deleteError && (
        <div className="alert alert-danger mt-2 mb-0 py-2 small" role="alert">
          {deleteError}
        </div>
      )}
    </li>
  );
}
