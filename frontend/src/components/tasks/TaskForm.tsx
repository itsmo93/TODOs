import { type FormEvent, useState } from 'react';
import axios from 'axios';
import { useCreateTask, useUpdateTask } from '../../hooks/useTaskMutations';
import type { ErrorResponse, TaskResponse } from '../../types';

interface TaskFormProps {
  task?: TaskResponse;
  onClose: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  boxSizing: 'border-box',
  fontSize: 14,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 4,
  fontWeight: 500,
};

const fieldErrorStyle: React.CSSProperties = {
  color: '#dc2626',
  fontSize: 13,
  marginTop: 4,
};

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
      <div style={fieldErrorStyle}>
        {errors.map((msg) => (
          <div key={msg}>{msg}</div>
        ))}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 480, margin: '0 auto', textAlign: 'left' }}>
      <h3 style={{ marginBottom: 16 }}>{isEdit ? 'Edit Task' : 'New Task'}</h3>

      {generalError && (
        <div role="alert" style={{ color: '#dc2626', background: '#fef2f2', padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>
          {generalError}
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="task-title" style={labelStyle}>Title</label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={200}
          style={inputStyle}
        />
        {renderFieldErrors('title')}
      </div>

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="task-description" style={labelStyle}>Description</label>
        <textarea
          id="task-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={3}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
        {renderFieldErrors('description')}
      </div>

      {isEdit && (
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="task-status" style={labelStyle}>Status</label>
          <select
            id="task-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={inputStyle}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          {renderFieldErrors('status')}
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="task-dueDate" style={labelStyle}>Due Date</label>
        <input
          id="task-dueDate"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          style={inputStyle}
        />
        {renderFieldErrors('dueDate')}
      </div>

      <div style={{ marginBottom: 24 }}>
        <label htmlFor="task-tags" style={labelStyle}>Tags (comma-separated)</label>
        <input
          id="task-tags"
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="e.g. work, urgent"
          style={inputStyle}
        />
        {renderFieldErrors('tags')}
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '8px 20px',
            borderRadius: 6,
            border: '1px solid #d1d5db',
            background: '#fff',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          style={{
            padding: '8px 20px',
            borderRadius: 6,
            border: 'none',
            background: 'var(--accent, #3b82f6)',
            color: '#fff',
            fontWeight: 600,
            cursor: isPending ? 'not-allowed' : 'pointer',
            opacity: isPending ? 0.7 : 1,
          }}
        >
          {isPending ? 'Saving…' : isEdit ? 'Update' : 'Create'}
        </button>
      </div>
    </form>
  );
}
