import { cva } from 'class-variance-authority';
import { Link } from 'react-router';
import type { ReactNode } from 'react';

const navLinkStyles = cva(
  [
    'flex shrink-0 items-center gap-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all',
    'outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring',
  ],
  {
    variants: {
      size: {
        sm: 'px-3 py-1.5',
        md: 'px-4 py-2 duration-200',
      },
      active: {
        true: 'border border-brand-muted bg-brand-subtle text-brand-strong',
        false: 'text-foreground-muted',
      },
    },
    // Hover feedback only on the desktop (md) nav, and only for links that aren't already active.
    compoundVariants: [{ size: 'md', active: false, className: 'hover:bg-surface-subtle hover:text-brand' }],
    defaultVariants: { size: 'md', active: false },
  },
);

interface NavLinkProps {
  to: string;
  isActive: boolean;
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function NavLink({ to, isActive, size = 'md', children }: NavLinkProps) {
  return (
    <Link to={to} prefetch="intent" className={navLinkStyles({ size, active: isActive })}>
      {children}
    </Link>
  );
}
