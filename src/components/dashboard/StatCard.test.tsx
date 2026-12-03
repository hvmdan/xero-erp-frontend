import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LayoutDashboard } from 'lucide-react';
import { StatCard } from '@/components/dashboard/StatCard';

describe('StatCard', () => {
  it('renders the label, value and hint', () => {
    render(<StatCard label="Revenue" value="$12,000" hint="vs last month" icon={LayoutDashboard} />);

    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('$12,000')).toBeInTheDocument();
    expect(screen.getByText('vs last month')).toBeInTheDocument();
  });

  it('omits the hint when none is provided', () => {
    render(<StatCard label="Orders" value="42" icon={LayoutDashboard} />);

    expect(screen.getByText('Orders')).toBeInTheDocument();
    expect(screen.queryByText('vs last month')).not.toBeInTheDocument();
  });
});
