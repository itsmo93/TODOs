import type { TaskListParams } from '../../types';

interface TaskFiltersProps {
  params: TaskListParams;
  onChange: (params: TaskListParams) => void;
}

export default function TaskFilters({ params, onChange }: TaskFiltersProps) {
  return (
    <div className="row g-2 mb-3">
      <div className="col-md-3 col-sm-6">
        <label className="form-label small fw-medium">Search</label>
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder="Search tasks…"
          value={params.search ?? ''}
          onChange={(e) => onChange({ ...params, search: e.target.value || undefined, page: 1 })}
          aria-label="Search tasks"
        />
      </div>

      <div className="col-md-2 col-sm-6">
        <label className="form-label small fw-medium">Status</label>
        <select
          className="form-select form-select-sm"
          value={params.status ?? ''}
          onChange={(e) => onChange({ ...params, status: e.target.value || undefined, page: 1 })}
          aria-label="Filter by status"
        >
          <option value="">All</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="col-md-2 col-sm-6">
        <label className="form-label small fw-medium">Due from</label>
        <input
          type="date"
          className="form-control form-control-sm"
          value={params.dueDateFrom ?? ''}
          onChange={(e) => onChange({ ...params, dueDateFrom: e.target.value || undefined, page: 1 })}
          aria-label="Due date from"
        />
      </div>

      <div className="col-md-2 col-sm-6">
        <label className="form-label small fw-medium">Due to</label>
        <input
          type="date"
          className="form-control form-control-sm"
          value={params.dueDateTo ?? ''}
          onChange={(e) => onChange({ ...params, dueDateTo: e.target.value || undefined, page: 1 })}
          aria-label="Due date to"
        />
      </div>

      <div className="col-md-3 col-sm-6">
        <label className="form-label small fw-medium">Tag</label>
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder="Filter by tag"
          value={params.tag ?? ''}
          onChange={(e) => onChange({ ...params, tag: e.target.value || undefined, page: 1 })}
          aria-label="Filter by tag"
        />
      </div>

      <div className="col-md-2 col-sm-6">
        <label className="form-label small fw-medium">Sort by</label>
        <select
          className="form-select form-select-sm"
          value={params.sortBy ?? 'createdAt'}
          onChange={(e) => onChange({ ...params, sortBy: e.target.value })}
          aria-label="Sort by field"
        >
          <option value="createdAt">Created date</option>
          <option value="dueDate">Due date</option>
          <option value="status">Status</option>
        </select>
      </div>

      <div className="col-md-2 col-sm-6">
        <label className="form-label small fw-medium">Direction</label>
        <select
          className="form-select form-select-sm"
          value={params.sortDirection ?? 'desc'}
          onChange={(e) => onChange({ ...params, sortDirection: e.target.value })}
          aria-label="Sort direction"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>
    </div>
  );
}
