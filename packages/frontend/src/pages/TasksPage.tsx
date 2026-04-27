import { useState } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useDeleteTask } from '../hooks/useTaskMutations';
import { useLogout } from '../hooks/useAuth';
import TaskList from '../components/tasks/TaskList';
import TaskFilters from '../components/tasks/TaskFilters';
import Pagination from '../components/tasks/Pagination';
import TaskForm from '../components/tasks/TaskForm';
import type { TaskListParams, TaskResponse } from '../types';

export default function TasksPage() {
  const [params, setParams] = useState<TaskListParams>({
    page: 1,
    pageSize: 10,
    sortBy: 'createdAt',
    sortDirection: 'desc',
  });
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [deleteErrors, setDeleteErrors] = useState<Record<number, string>>({});

  const { data, isLoading, isError, error, refetch } = useTasks(params);
  const deleteMutation = useDeleteTask();
  const logout = useLogout();

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        setDeleteErrors((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      },
      onError: (err) => {
        const message =
          err instanceof Error ? err.message : 'Failed to delete task';
        setDeleteErrors((prev) => ({ ...prev, [id]: message }));
      },
    });
  };

  const handlePageChange = (page: number) => {
    setParams((prev) => ({ ...prev, page }));
  };

  const handleFilterChange = (updated: TaskListParams) => {
    setParams(updated);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingTask(null);
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <h1 style={{ margin: 0 }}>My Tasks</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => {
              setEditingTask(null);
              setShowForm(true);
            }}
            style={{
              padding: '8px 16px',
              borderRadius: 6,
              border: 'none',
              background: 'var(--accent, #3b82f6)',
              color: '#fff',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            New Task
          </button>
          <button
            onClick={logout}
            style={{
              padding: '8px 16px',
              borderRadius: 6,
              border: '1px solid #d1d5db',
              background: '#fff',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <TaskFilters params={params} onChange={handleFilterChange} />

      <TaskList
        tasks={data?.items ?? []}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        onEdit={handleEdit}
        onDelete={handleDelete}
        deleteErrors={deleteErrors}
      />

      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          onPageChange={handlePageChange}
        />
      )}

      {showForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              width: '100%',
              maxWidth: 520,
              maxHeight: '90vh',
              overflow: 'auto',
            }}
          >
            <TaskForm
              task={editingTask ?? undefined}
              onClose={handleFormClose}
            />
          </div>
        </div>
      )}
    </div>
  );
}
