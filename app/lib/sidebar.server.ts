import { createCookie } from 'react-router';

// Non-sensitive display preference, so it's unsigned. httpOnly: only the server reads it (layout loader),
// so the first paint already has the right sidebar width - no flash and no hydration mismatch.
const sidebarCookie = createCookie('sidebar', {
  path: '/',
  sameSite: 'lax',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 24 * 365,
});

// A missing, malformed or tampered cookie falls back to expanded.
export async function getSidebarCollapsed(request: Request): Promise<boolean> {
  const value: unknown = await sidebarCookie.parse(request.headers.get('Cookie'));

  return value === true;
}

export function serializeSidebarCollapsed(collapsed: boolean): Promise<string> {
  return sidebarCookie.serialize(collapsed);
}
