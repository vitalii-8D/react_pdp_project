import { Form, Link, useLocation } from 'react-router';

import { Icons } from './Icons';
import { LogoMark } from './LogoMark';
import { MobileNav } from './MobileNav';
import { ThemeToggle } from './ThemeToggle';
import { buttonStyles } from './Button';
import { cn } from '../lib/cn';
import { avatarUrl } from '../lib/images';
import type { NavGroup } from '../lib/navigation';
import { paths } from '../lib/paths';
import type { UserEntity } from '../lib/types';

interface HeaderProps {
  user?: UserEntity;
  // Signed-in navigation groups. When present the sidebar owns the logo on md+ and this bar shows the
  // phone hamburger instead; without them (anonymous visitors) the bar carries the logo alone.
  navGroups?: NavGroup[];
}

export function Header({ user, navGroups }: HeaderProps) {
  const location = useLocation();
  const loginHref = paths.login(location.pathname + location.search);
  const hasSidebar = Boolean(navGroups);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-sm backdrop-blur-md">
      <div className={hasSidebar ? 'px-gutter' : 'page-container'}>
        <div className="flex h-header items-center gap-2">
          {navGroups && <MobileNav groups={navGroups} />}
          <Link to={paths.posts()} className={cn('group flex items-center gap-3', hasSidebar && 'md:hidden')}>
            <LogoMark className="transition-transform group-hover:scale-105" />
            <span className="hidden text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-brand xs:inline">
              PostShare
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
            {user ? (
              <>
                <div className="flex items-center gap-2 border-l border-border pl-2 sm:pl-3">
                  <Link
                    to={paths.profile()}
                    title="View profile"
                    className="group flex items-center gap-2 rounded-full p-1 outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <img
                      className="size-9 rounded-full object-cover ring-2 ring-transparent transition-all duration-200 group-hover:ring-focus-ring"
                      src={user.avatar?.url ?? avatarUrl(user.id)}
                      alt={user.name}
                    />
                    <span className="hidden text-sm font-bold text-foreground-body transition-colors group-hover:text-brand lg:block">
                      {user.name}
                    </span>
                  </Link>

                  <Form method="post" action={paths.logout()}>
                    <button
                      type="submit"
                      title="Log out"
                      className="rounded-xl p-1.5 text-foreground-faint outline-hidden transition-all hover:bg-danger-subtle hover:text-danger-soft focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Icons.Logout />
                    </button>
                  </Form>
                </div>
              </>
            ) : (
              <Link to={loginHref} className={buttonStyles()}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
