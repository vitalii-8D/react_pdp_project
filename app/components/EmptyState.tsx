import type { ReactNode } from 'react';

import { Card } from './Card';

interface EmptyStateProps {
  title: ReactNode;
  children?: ReactNode;
}

// Placeholder card for an empty list or a search with no results; `children` is an optional CTA.
export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <Card className="p-12 text-center">
      <p className="text-lg text-foreground-faint">{title}</p>
      {children}
    </Card>
  );
}
