import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskFilters from '../TaskFilters';
import { describe, it, expect, vi } from 'vitest';
import type { TaskListParams } from '@todos/sdk';

const defaultParams: TaskListParams = {
  page: 1,
  pageSize: 10,
  sortBy: 'createdAt',
  sortDirection: 'desc',
};

describe('TaskFilters', () => {
  it('renders all filter inputs', () => {
    render(<TaskFilters params={defaultParams} onChange={vi.fn()} />);

    expect(screen.getByLabelText(/search tasks/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/filter by status/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due date from/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due date to/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/filter by tag/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sort by field/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sort direction/i)).toBeInTheDocument();
  });

  it('displays current param values', () => {
    const params: TaskListParams = {
      ...defaultParams,
      search: 'groceries',
      status: 'Pending',
      tag: 'shopping',
    };
    render(<TaskFilters params={params} onChange={vi.fn()} />);

    expect(screen.getByLabelText(/search tasks/i)).toHaveValue('groceries');
    expect(screen.getByLabelText(/filter by status/i)).toHaveValue('Pending');
    expect(screen.getByLabelText(/filter by tag/i)).toHaveValue('shopping');
  });

  it('calls onChange with search value and resets page to 1', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TaskFilters params={defaultParams} onChange={onChange} />);

    await user.type(screen.getByLabelText(/search tasks/i), 'a');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'a', page: 1 }),
    );
  });

  it('calls onChange with status filter and resets page to 1', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TaskFilters params={defaultParams} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'Completed');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Completed', page: 1 }),
    );
  });

  it('calls onChange with undefined status when "All" is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const params = { ...defaultParams, status: 'Pending' };
    render(<TaskFilters params={params} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText(/filter by status/i), '');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ status: undefined, page: 1 }),
    );
  });

  it('calls onChange with tag filter and resets page to 1', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TaskFilters params={defaultParams} onChange={onChange} />);

    await user.type(screen.getByLabelText(/filter by tag/i), 'w');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ tag: 'w', page: 1 }),
    );
  });

  it('calls onChange with sortBy when sort field changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TaskFilters params={defaultParams} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText(/sort by field/i), 'dueDate');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ sortBy: 'dueDate' }),
    );
  });

  it('calls onChange with sortDirection when direction changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TaskFilters params={defaultParams} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText(/sort direction/i), 'asc');

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ sortDirection: 'asc' }),
    );
  });

  it('has all status options', () => {
    render(<TaskFilters params={defaultParams} onChange={vi.fn()} />);

    const statusSelect = screen.getByLabelText(/filter by status/i);
    const options = statusSelect.querySelectorAll('option');
    const values = Array.from(options).map((o) => o.textContent);

    expect(values).toEqual(['All', 'Pending', 'In Progress', 'Completed']);
  });

  it('has all sort by options', () => {
    render(<TaskFilters params={defaultParams} onChange={vi.fn()} />);

    const sortSelect = screen.getByLabelText(/sort by field/i);
    const options = sortSelect.querySelectorAll('option');
    const values = Array.from(options).map((o) => o.value);

    expect(values).toEqual(['createdAt', 'dueDate', 'status']);
  });

  it('has ascending and descending direction options', () => {
    render(<TaskFilters params={defaultParams} onChange={vi.fn()} />);

    const dirSelect = screen.getByLabelText(/sort direction/i);
    const options = dirSelect.querySelectorAll('option');
    const values = Array.from(options).map((o) => o.value);

    expect(values).toEqual(['desc', 'asc']);
  });
});
