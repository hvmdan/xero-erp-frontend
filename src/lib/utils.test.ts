import { describe, expect, it } from 'vitest';
import { cn, formatDate, initials } from '@/lib/utils';

describe('cn', () => {
  it('merges conditional class names', () => {
    expect(cn('p-2', false && 'hidden', 'font-bold')).toBe('p-2 font-bold');
  });

  it('resolves conflicting tailwind utilities with the last value winning', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
  });
});

describe('initials', () => {
  it('returns uppercased first letters of both names', () => {
    expect(initials('jane', 'doe')).toBe('JD');
  });

  it('handles a missing last name', () => {
    expect(initials('jane')).toBe('J');
  });

  it('falls back to a placeholder when no name is provided', () => {
    expect(initials()).toBe('?');
  });
});

describe('formatDate', () => {
  it('returns a dash for empty values', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('')).toBe('—');
  });

  it('formats a date string', () => {
    expect(formatDate('2026-12-01T00:00:00.000Z')).toMatch(/2026/);
  });

  it('formats a Date instance', () => {
    expect(formatDate(new Date('2026-12-01T00:00:00.000Z'))).toMatch(/2026/);
  });
});
