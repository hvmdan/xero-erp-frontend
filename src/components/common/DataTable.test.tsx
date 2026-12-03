import { describe, expect, it, vi } from 'vitest';
import { type ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, type Column } from '@/components/common/DataTable';

interface Row {
  id: string;
  name: string;
  email: string;
}

const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', render: (row) => row.name, sortable: true },
  { key: 'email', header: 'Email', render: (row) => row.email },
];

const rows: Row[] = [
  { id: '1', name: 'Ada Lovelace', email: 'ada@example.com' },
  { id: '2', name: 'Alan Turing', email: 'alan@example.com' },
];

function renderTable(overrides: Partial<ComponentProps<typeof DataTable<Row>>> = {}) {
  const props = {
    columns,
    rows,
    rowKey: (row: Row) => row.id,
    loading: false,
    emptyMessage: 'Nothing here yet',
    page: 1,
    limit: 10,
    total: rows.length,
    onPageChange: vi.fn(),
    ...overrides,
  };
  render(<DataTable<Row> {...props} />);
  return props;
}

describe('DataTable', () => {
  it('renders a row for each record', () => {
    renderTable();

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('alan@example.com')).toBeInTheDocument();
    expect(screen.getByText('Showing 1–2 of 2')).toBeInTheDocument();
  });

  it('renders the empty message when there are no rows', () => {
    renderTable({ rows: [], total: 0 });

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.getByText('No records')).toBeInTheDocument();
  });

  it('invokes onSort with the column key when a sortable header is clicked', async () => {
    const user = userEvent.setup();
    const props = renderTable({ onSort: vi.fn() });

    await user.click(screen.getByRole('button', { name: /name/i }));

    expect(props.onSort).toHaveBeenCalledWith('name');
  });

  it('invokes onPageChange when Next is clicked', async () => {
    const user = userEvent.setup();
    const props = renderTable({ total: 25, page: 1, limit: 10 });

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(props.onPageChange).toHaveBeenCalledWith(2);
  });

  it('disables pagination controls while loading', () => {
    renderTable({ loading: true });

    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('invokes onRowClick when a row is clicked', async () => {
    const user = userEvent.setup();
    const props = renderTable({ onRowClick: vi.fn() });

    await user.click(screen.getByText('Ada Lovelace'));

    expect(props.onRowClick).toHaveBeenCalledWith(rows[0]);
  });
});
