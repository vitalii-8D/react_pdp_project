import { useId } from 'react';
import { useLocation } from 'react-router';

import { Icons } from './Icons';
import { NavLink } from './NavLink';
import { cn } from '../lib/cn';
import { isNavItemActive } from '../lib/navigation';
import type { NavGroup } from '../lib/navigation';

interface SidebarNavProps {
  groups: NavGroup[];
  collapsed?: boolean;
  onNavigate?: () => void;
}

// The grouped link list, shared by the desktop rail and the phone drawer. Presentational: the groups
// arrive as props, the active item comes from the current URL.
export function SidebarNav({ groups, collapsed = false, onNavigate }: SidebarNavProps) {
  const { pathname } = useLocation();
  // Two copies of this list exist in the DOM (rail + drawer), so heading ids must be per instance.
  const idPrefix = useId();

  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
      {groups.map((group, index) => {
        const headingId = `${idPrefix}-${group.id}`;

        return (
          <section
            key={group.id}
            aria-labelledby={headingId}
            className={cn(collapsed && index > 0 && 'mt-2 border-t border-border pt-2')}
          >
            <h2
              id={headingId}
              className={cn(
                collapsed
                  ? 'sr-only'
                  : 'px-3 pt-4 pb-1 text-2xs font-semibold tracking-wider text-foreground-faint uppercase',
              )}
            >
              {group.label}
            </h2>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = Icons[item.icon];

                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      isActive={isNavItemActive(pathname, item)}
                      collapsed={collapsed}
                      icon={<Icon />}
                      onNavigate={onNavigate}
                    >
                      {item.label}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
