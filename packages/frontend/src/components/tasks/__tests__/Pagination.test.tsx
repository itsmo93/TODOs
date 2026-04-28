import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Pagination from '../Pagination';
import { describe, it, expect, vi } from 'vitest';

describe('Pagination', () => {
  it('renders nothing when totalCount is 0', () => {
    const { container } = render(
      <Pagination page={1} pageSize={10} totalCount={0} onPageChange={vi.fn()} />,
    );

    expect(container.innerHTML).toBe('');
  });

  it('renders page info text', () => {
    render(
      <Pagination page={1} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
    expect(screen.getByText(/25 total items/i)).toBeInTheDocument();
  });

  it('renders Previous and Next buttons', () => {
    render(
      <Pagination page={2} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /previous page/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next page/i })).toBeInTheDocument();
  });

  it('disables Previous button on first page', () => {
    render(
      <Pagination page={1} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled();
  });

  it('disables Next button on last page', () => {
    render(
      <Pagination page={3} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled();
  });

  it('enables both buttons on a middle page', () => {
    render(
      <Pagination page={2} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /previous page/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /next page/i })).toBeEnabled();
  });

  it('calls onPageChange with page - 1 when Previous is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} pageSize={10} totalCount={25} onPageChange={onPageChange} />,
    );

    await user.click(screen.getByRole('button', { name: /previous page/i }));

    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('calls onPageChange with page + 1 when Next is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} pageSize={10} totalCount={25} onPageChange={onPageChange} />,
    );

    await user.click(screen.getByRole('button', { name: /next page/i }));

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('handles single page correctly', () => {
    render(
      <Pagination page={1} pageSize={10} totalCount={5} onPageChange={vi.fn()} />,
    );

    expect(screen.getByText(/page 1 of 1/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled();
  });

  it('calculates total pages correctly with exact division', () => {
    render(
      <Pagination page={1} pageSize={10} totalCount={20} onPageChange={vi.fn()} />,
    );

    expect(screen.getByText(/page 1 of 2/i)).toBeInTheDocument();
  });

  it('has accessible navigation landmark', () => {
    render(
      <Pagination page={1} pageSize={10} totalCount={25} onPageChange={vi.fn()} />,
    );

    expect(screen.getByRole('navigation', { name: /task pagination/i })).toBeInTheDocument();
  });
});
