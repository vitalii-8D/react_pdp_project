import { Form, Link, useLocation } from 'react-router';

import { Icons } from './Icons';
import { LogoMark } from './LogoMark';
import { NavLink } from './NavLink';
import { ThemeToggle } from './ThemeToggle';
import { buttonStyles } from './Button';
import { avatarUrl } from '../lib/images';
import { paths } from '../lib/paths';
import { UserRole } from '../enums/user-role.enum';
import type { UserEntity } from '../lib/types';

export function Header({ user }: { user?: UserEntity }) {
  const location = useLocation();
  const isMyPosts = location.pathname.startsWith(paths.myPosts());
  const isPosts = location.pathname === paths.posts();
  // Exact segment match - a plain prefix check would also light up Chat on /chat-v2.
  const isChat = location.pathname === paths.chat() || location.pathname.startsWith(`${paths.chat()}/`);
  const isChatV2 = location.pathname.startsWith(paths.chatV2());
  const isUsers = location.pathname.startsWith(paths.users());
  const isAnalytics = location.pathname.startsWith(paths.analytics());
  const isAdmin = user?.role === UserRole.Admin;
  const loginHref = paths.login(location.pathname + location.search);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-sm backdrop-blur-md">
      <div className="page-container">
        <div className="flex h-header items-center justify-between">
          <Link to={paths.posts()} className="group flex items-center gap-3">
            <LogoMark className="transition-transform group-hover:scale-105" />
            <span className="text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-brand max-[26rem]:hidden">
              PostShare
            </span>
          </Link>

          <nav className="hidden gap-1 md:flex md:gap-2 max-lg:[&_svg]:hidden">
            <NavLink to={paths.posts()} isActive={isPosts}>
              <Icons.Post />
              Posts
            </NavLink>
            {user && (
              <NavLink to={paths.myPosts()} isActive={isMyPosts}>
                <Icons.MyPosts />
                My Posts
              </NavLink>
            )}
            {user && (
              <NavLink to={paths.chat()} isActive={isChat}>
                <Icons.Chat />
                Chat
              </NavLink>
            )}
            {user && (
              <NavLink to={paths.chatV2()} isActive={isChatV2}>
                <Icons.Chat />
                Chat V2
              </NavLink>
            )}
            {user && (
              <NavLink to={paths.users()} isActive={isUsers}>
                <Icons.Users />
                Users
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to={paths.analytics()} isActive={isAnalytics}>
                <Icons.Analytics />
                Analytics
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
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

        <nav className="flex gap-1 overflow-x-auto pb-3 md:hidden">
          <NavLink to={paths.posts()} isActive={isPosts} size="sm">
            <Icons.Post />
            Posts
          </NavLink>

          {user && (
            <NavLink to={paths.myPosts()} isActive={isMyPosts} size="sm">
              <Icons.MyPosts />
              My Posts
            </NavLink>
          )}

          {user && (
            <NavLink to={paths.chat()} isActive={isChat} size="sm">
              <Icons.Chat />
              Chat
            </NavLink>
          )}

          {user && (
            <NavLink to={paths.chatV2()} isActive={isChatV2} size="sm">
              <Icons.Chat />
              Chat V2
            </NavLink>
          )}

          {user && (
            <NavLink to={paths.users()} isActive={isUsers} size="sm">
              <Icons.Users />
              Users
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to={paths.analytics()} isActive={isAnalytics} size="sm">
              <Icons.Analytics />
              Analytics
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
