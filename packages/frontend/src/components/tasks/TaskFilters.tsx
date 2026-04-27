import type { TaskListParams } from '../../types';

interface TaskFiltersProps {
  params: TaskListParams;
  onChange: (params: TaskListParams) => void;
}

const inputStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  fontSize: 14,
  minWidth: 0,
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 13,
  color: '#374151',
  fontWeight: 500,
};

export default function TaskFilters({ params, onChange }: TaskFiltersProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'flex-end',
        padding: '12px 0',
      }}
    >
      <label style={labelStyle}>
        Search
        <input
          type="text"
          placeholder="Search tasks…"
          value={params.search ?? ''}
          onChange={(e) => onChange({ ...params, search: e.target.value || undefined, page: 1 })}
          style={{ ...inputStyle, minWidth: 160 }}
          aria-label="Search tasks"
        />
      </label>

      <label style={labelStyle}>
        Status
        <select
          value={params.status ?? ''}
          onChange={(e) => onChange({ ...params, status: e.target.value || undefined, page: 1 })}
          style={inputStyle}
          aria-label="Filter by status"
        >
          <option value="">All</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </label>

      <label style={labelStyle}>
        Due from
        <input
          type="date"
          value={params.dueDateFrom ?? ''}
          onChange={(e) => onChange({ ...params, dueDateFrom: e.target.value || undefined, page: 1 })}
          style={inputStyle}
          aria-label="Due date from"
        />
      </label>

      <label style={labelStyle}>
        Due to
        <input
          type="date"
          value={params.dueDateTo ?? ''}
          onChange={(e) => onChange({ ...params, dueDateTo: e.target.value || undefined, page: 1 })}
          style={inputStyle}
          aria-label="Due date to"
        />
      </label>

      <label style={labelStyle}>
        Tag
        <input
          type="text"
          placeholder="Filter by tag"
          value={params.tag ?? ''}
          onChange={(e) => onChange({ ...params, tag: e.target.value || undefined, page: 1 })}
          style={inputStyle}
          aria-label="Filter by tag"
        />
      </label>

      <label style={labelStyle}>
        Sort by
        <select
          value={params.sortBy ?? 'createdAt'}
          onChange={(e) => onChange({ ...params, sortBy: e.target.value })}
          style={inputStyle}
          aria-label="Sort by field"
        >
          <option value="createdAt">Created date</option>
          <option value="dueDate">Due date</option>
          <option value="status">Status</option>
        </select>
      </label>

      <label style={labelStyle}>
        Direction
        <select
          value={params.sortDirection ?? 'desc'}
          onChange={(e) => onChange({ ...params, sortDirection: e.target.value })}
          style={inputStyle}
          aria-label="Sort direction"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </label>
    </div>
  );
}
