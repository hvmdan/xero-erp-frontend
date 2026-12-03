import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/badge';

describe('Badge', () => {
  it('renders its children', () => {
    render(<Badge>New</Badge>);

    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('applies the default variant styling', () => {
    render(<Badge data-testid="badge">Draft</Badge>);

    expect(screen.getByTestId('badge').className).toContain('text-primary');
  });

  it('applies the selected variant styling', () => {
    render(
      <Badge data-testid="badge" variant="destructive">
        Overdue
      </Badge>,
    );

    expect(screen.getByTestId('badge').className).toContain('text-destructive');
  });

  it('merges custom class names', () => {
    render(
      <Badge data-testid="badge" className="ml-2">
        Tag
      </Badge>,
    );

    expect(screen.getByTestId('badge').className).toContain('ml-2');
  });
});
