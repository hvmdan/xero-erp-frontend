import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Thin placeholder used by module stub pages until the real UI lands. */
export function ModulePlaceholder({ title }: { title: string }) {
  return (
    <Card className="animate-fade-up border-dashed">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>This module is being finalised.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          The {title} module will be connected to the live Xero ERP API in a later phase.
        </p>
      </CardContent>
    </Card>
  );
}

export type ModulePlaceholderProps = { title: string };

export function PlaceholderShell({ children }: { children: ReactNode }) {
  return <div className="space-y-5">{children}</div>;
}
