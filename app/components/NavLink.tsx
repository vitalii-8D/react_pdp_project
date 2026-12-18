import { cva } from 'class-variance-authority';
import { Link } from 'react-router';
import type { ReactNode } from 'react';

const navLinkStyles = cva(
  [
    'flex items-center gap-3 rounded-xl py-2 text-sm font-semibold whitespace-nowrap transition-colors',
    'outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring',
  ],
  {
    variants: {
      active: {
        true: 'border border-brand-muted bg-brand-subtle text-brand-strong',
        false: 'border border-transparent text-foreground-muted hover:bg-surface-muted hover:text-brand',
      },
      // Collapsed rail: icon only, centered. The label stays in the DOM (sr-only) as the accessible name.
      collapsed: {
        true: 'justify-center px-0',
        false: 'px-3',
      },
    },
    defaultVariants: { active: false, collapsed: false },
  },
);

interface NavLinkProps {
  to: string;
  isActive: boolean;
  collapsed?: boolean;
  icon: ReactNode;
  onNavigate?: () => void;
  children: ReactNode;
}

export function NavLink({ to, isActive, collapsed = false, icon, onNavigate, children }: NavLinkProps) {
  return (
    <Link
      to={to}
      prefetch="intent"
      aria-current={isActive ? 'page' : undefined}
      title={collapsed ? String(children) : undefined}
      onClick={onNavigate}
      className={navLinkStyles({ active: isActive, collapsed })}
    >
      {icon}
      <span className={collapsed ? 'sr-only' : undefined}>{children}</span>
    </Link>
  );
}
