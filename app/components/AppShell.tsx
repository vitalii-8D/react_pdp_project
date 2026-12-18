import type { ReactNode } from 'react';

import { Footer } from './Footer';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed';
import { getNavGroups } from '../lib/navigation';
import type { UserEntity } from '../lib/types';

interface AppShellProps {
  user?: UserEntity | null;
  children: ReactNode;
}

// Page frame shared by the route and its ErrorBoundary: sidebar (signed-in, md+) beside the header,
// content and footer column. Anonymous visitors get the header-only layout they had before.
export function AppShell({ user, children }: AppShellProps) {
  const collapsed = useSidebarCollapsed();
  const navGroups = user ? getNavGroups(user) : undefined;

  return (
    <div className="flex min-h-dvh bg-surface-subtle">
      <a
        href="#main-content"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-xl focus-visible:bg-surface focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-brand focus-visible:shadow-lg focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        Skip to content
      </a>
      {navGroups && <Sidebar groups={navGroups} collapsed={collapsed} />}
      <div className="flex min-w-0 grow flex-col">
        <Header user={user ?? undefined} navGroups={navGroups} />
        <main id="main-content" tabIndex={-1} className="page-container grow py-8 outline-hidden">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
