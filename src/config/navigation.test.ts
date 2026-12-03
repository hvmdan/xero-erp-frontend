import { describe, expect, it } from 'vitest';
import { allNavItems, navigation } from '@/config/navigation';

describe('navigation', () => {
  it('is a non-empty list of groups with labels and items', () => {
    expect(navigation.length).toBeGreaterThan(0);
    for (const group of navigation) {
      expect(group.label).toBeTruthy();
      expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it('gives every item a label, an absolute path and an icon', () => {
    for (const item of allNavItems) {
      expect(item.label).toBeTruthy();
      expect(item.path.startsWith('/')).toBe(true);
      expect(item.icon).toBeDefined();
    }
  });

  it('uses unique paths across all items', () => {
    const paths = allNavItems.map((item) => item.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('exposes the dashboard as an unrestricted overview entry', () => {
    const dashboard = allNavItems.find((item) => item.path === '/dashboard');
    expect(dashboard?.label).toBe('Dashboard');
    expect(dashboard?.permission).toBeUndefined();
  });

  it('flattens every group item into allNavItems', () => {
    const total = navigation.reduce((sum, group) => sum + group.items.length, 0);
    expect(allNavItems).toHaveLength(total);
  });
});
