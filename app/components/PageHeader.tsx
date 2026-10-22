import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  const heading = (
    <div>
      <h1 className="text-display text-foreground">{title}</h1>
      {description && <p className="mt-1 text-foreground-subtle">{description}</p>}
    </div>
  );

  if (!actions) {
    return heading;
  }

  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      {heading}
      {actions}
    </div>
  );
}
