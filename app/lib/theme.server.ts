import { createCookie } from 'react-router';

import { Theme } from '../enums/theme.enum';

// Non-sensitive display preference, so it's unsigned. httpOnly: only the server reads it (root loader),
// the browser applies it through the `class` on <html>.
const themeCookie = createCookie('theme', {
  path: '/',
  sameSite: 'lax',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 24 * 365,
});

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (Object.values(Theme) as string[]).includes(value);
}

// A missing, malformed or tampered cookie falls back to System.
export async function getTheme(request: Request): Promise<Theme> {
  const value: unknown = await themeCookie.parse(request.headers.get('Cookie'));

  return isTheme(value) ? value : Theme.System;
}

export function serializeTheme(theme: Theme): Promise<string> {
  return themeCookie.serialize(theme);
}
