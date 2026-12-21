import type { Icons } from '../components/Icons';
import { UserRole } from '../enums/user-role.enum';
import { paths } from './paths';

export interface NavItem {
  label: string;
  to: string;
  icon: keyof typeof Icons;
  // Active only on `to` itself (plus `activeFor`) instead of on every path below it.
  end?: boolean;
  // Extra path prefixes that also light the item up, e.g. post detail pages under Posts.
  activeFor?: string[];
  adminOnly?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

// The single source of truth for signed-in navigation. Adding a page means adding one line here.
const NAV_GROUPS: NavGroup[] = [
  {
    id: 'content',
    label: 'Content',
    items: [
      { label: 'Posts', to: paths.posts(), icon: 'Post', end: true, activeFor: ['/posts'] },
      { label: 'My Posts', to: paths.myPosts(), icon: 'MyPosts' },
    ],
  },
  {
    id: 'community',
    label: 'Community',
    items: [
      { label: 'Chat', to: paths.chat(), icon: 'Chat' },
      { label: 'Chat V2', to: paths.chatV2(), icon: 'Chat' },
      { label: 'Users', to: paths.users(), icon: 'Users' },
    ],
  },
  // Demo pages are a development aid, not part of the production app.
  ...(process.env.NODE_ENV === 'production'
    ? []
    : [
        {
          id: 'playground',
          label: 'Playground',
          items: [{ label: 'Autocomplete', to: paths.autocomplete(), icon: 'Search' as const }],
        },
      ]),
  {
    id: 'admin',
    label: 'Admin',
    items: [{ label: 'Analytics', to: paths.analytics(), icon: 'Analytics', adminOnly: true }],
  },
];

// Groups the given user may see; a group with no visible items is dropped.
export function getNavGroups(user: { role: UserRole }): NavGroup[] {
  const isAdmin = user.role === UserRole.Admin;

  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.adminOnly || isAdmin),
  })).filter((group) => group.items.length > 0);
}

// Segment-aware match: /chat must not light up on /chat-v2.
function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.end) {
    return pathname === item.to || (item.activeFor ?? []).some((base) => isUnder(pathname, base));
  }

  return isUnder(pathname, item.to);
}
