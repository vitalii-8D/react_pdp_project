import { Link, useFetcher, useLocation } from 'react-router';

import { Icons } from './Icons';
import { LogoMark } from './LogoMark';
import { SidebarNav } from './SidebarNav';
import { SidebarFormField } from '../enums/sidebar.enum';
import { cn } from '../lib/cn';
import type { NavGroup } from '../lib/navigation';
import { paths } from '../lib/paths';

export const SIDEBAR_ID = 'app-sidebar';

interface SidebarProps {
  groups: NavGroup[];
  collapsed: boolean;
}

// Desktop rail (md and up). Below md it is hidden and MobileNav takes over.
export function Sidebar({ groups, collapsed }: SidebarProps) {
  return (
    <aside
      id={SIDEBAR_ID}
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface md:flex',
        'transition-[width] duration-200 motion-reduce:transition-none',
        collapsed ? 'w-18' : 'w-60',
      )}
    >
      <div className={cn('flex gap-2 p-3', collapsed ? 'flex-col items-center' : 'items-center justify-between')}>
        <Link
          to={paths.posts()}
          aria-label="PostShare home"
          className="group flex items-center gap-3 rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <LogoMark className="transition-transform group-hover:scale-105" />
          {!collapsed && (
            <span className="text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-brand">
              PostShare
            </span>
          )}
        </Link>
        <SidebarToggle collapsed={collapsed} />
      </div>
      <SidebarNav groups={groups} collapsed={collapsed} />
    </aside>
  );
}

// A plain form post, so it works before hydration / without JS (the action then redirects back).
// defaultShouldRevalidate={false}: page loaders don't re-run; the layout loader opts back in.
function SidebarToggle({ collapsed }: { collapsed: boolean }) {
  const fetcher = useFetcher<{ error?: string }>();
  const location = useLocation();
  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <fetcher.Form method="post" action={paths.sidebar()} defaultShouldRevalidate={false}>
      <input type="hidden" name={SidebarFormField.From} value={location.pathname + location.search} />
      <button
        type="submit"
        name={SidebarFormField.Collapsed}
        value={String(!collapsed)}
        aria-expanded={!collapsed}
        aria-controls={SIDEBAR_ID}
        aria-label={label}
        title={label}
        className="flex size-8 items-center justify-center rounded-lg text-foreground-subtle outline-hidden transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <Icons.PanelLeft />
      </button>
    </fetcher.Form>
  );
}
