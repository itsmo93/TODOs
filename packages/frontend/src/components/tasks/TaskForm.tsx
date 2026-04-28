import { type FormEvent, useState } from 'react';
import axios from 'axios';
import { useCreateTask, useUpdateTask } from '../../hooks/useTaskMutations';
import type { ErrorResponse, TaskResponse } from '../../types';

interface TaskFormProps {
  task?: TaskResponse;
  onClose: () => void;
}

export default function TaskForm({ task, onClose }: TaskFormProps) {
  const isEdit = !!task;

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState(task?.status ?? 'Pending');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '');
  const [tagsInput, setTagsInput] = useState(task?.tags.join(', ') ?? '');
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const parseTags = (input: string): string[] =>
    input.split(',').map((t) => t.trim()).filter(Boolean);

  const handleError = (err: unknown) => {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data as ErrorResponse | undefined;
      setGeneralError(data?.message ?? 'An unexpected error occurred');
      setFieldErrors(data?.errors ?? {});
    } else {
      setGeneralError('An unexpected error occurred');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    const tags = parseTags(tagsInput);

    if (isEdit) {
      updateMutation.mutate(
        {
          id: task.id,
          data: {
            title,
            description: description || undefined,
            status,
            dueDate: dueDate || undefined,
            tags: tags.length > 0 ? tags : undefined,
          },
        },
        { onSuccess: () => onClose(), onError: handleError },
      );
    } else {
      createMutation.mutate(
        {
          title,
          description: description || undefined,
          dueDate: dueDate || undefined,
          tags: tags.length > 0 ? tags : undefined,
        },
        { onSuccess: () => onClose(), onError: handleError },
      );
    }
  };

  const renderFieldErrors = (field: string) => {
    const key = Object.keys(fieldErrors).find(
      (k) => k.toLowerCase() === field.toLowerCase(),
    );
    const errors = key ? fieldErrors[key] : undefined;
    if (!errors?.length) return null;
    return (
      <div className="invalid-feedback d-block">
        {errors.map((msg) => (
          <div key={msg}>{msg}</div>
        ))}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <h5 className="mb-3">{isEdit ? 'Edit Task' : 'New Task'}</h5>

      {generalError && (
        <div className="alert alert-danger" role="alert">
          {generalError}
        </div>
      )}

      <div className="mb-3">
        <label htmlFor="task-title" className="form-label">Title</label>
        <input
          id="task-title"
          type="text"
          className="form-control"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={200}
        />
        {renderFieldErrors('title')}
      </div>

      <div className="mb-3">
        <label htmlFor="task-description" className="form-label">Description</label>
        <textarea
          id="task-description"
          className="form-control"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={3}
        />
        {renderFieldErrors('description')}
      </div>

      {isEdit && (
        <div className="mb-3">
          <label htmlFor="task-status" className="form-label">Status</label>
          <select
            id="task-status"
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          {renderFieldErrors('status')}
        </div>
      )}

      <div className="mb-3">
        <label htmlFor="task-dueDate" className="form-label">Due Date</label>
        <input
          id="task-dueDate"
          type="date"
          className="form-control"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        {renderFieldErrors('dueDate')}
      </div>

      <div className="mb-4">
        <label htmlFor="task-tags" className="form-label">Tags (comma-separated)</label>
        <input
          id="task-tags"
          type="text"
          className="form-control"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="e.g. work, urgent"
        />
        {renderFieldErrors('tags')}
      </div>

      <div className="d-flex gap-2 justify-content-end">
        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? 'Saving…' : isEdit ? 'Update' : 'Create'}
        </button>
      </div>
    </form>
  );
}
