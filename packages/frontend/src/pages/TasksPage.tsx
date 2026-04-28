import { useState } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useDeleteTask } from '../hooks/useTaskMutations';
import { useLogout } from '../hooks/useAuth';
import TaskList from '../components/tasks/TaskList';
import TaskFilters from '../components/tasks/TaskFilters';
import Pagination from '../components/tasks/Pagination';
import TaskForm from '../components/tasks/TaskForm';
import type { TaskListParams, TaskResponse } from '@todos/sdk';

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
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">My Tasks</h1>
        <div className="d-flex gap-2">
          <button
            className="btn btn-primary"
            onClick={() => { setEditingTask(null); setShowForm(true); }}
          >
            New Task
          </button>
          <button className="btn btn-outline-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body pb-2">
          <TaskFilters params={params} onChange={handleFilterChange} />
        </div>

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
          <div className="card-footer bg-transparent">
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              totalCount={data.totalCount}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
          onClick={(e) => { if (e.target === e.currentTarget) handleFormClose(); }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-body p-4">
                <TaskForm
                  task={editingTask ?? undefined}
                  onClose={handleFormClose}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
