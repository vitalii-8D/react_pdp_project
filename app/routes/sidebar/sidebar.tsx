import { data, redirect } from 'react-router';

import type { Route } from './+types/sidebar';
import { SidebarFormField } from '../../enums/sidebar.enum';
import { safeRedirectPath } from '../../lib/safe-redirect';
import { serializeSidebarCollapsed } from '../../lib/sidebar.server';

// Resource route (no default export), hit through the sidebar toggle's fetcher. Public on purpose,
// like /theme: it only sets a non-sensitive display cookie. No redirect for fetchers, so the user stays put.
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const value = formData.get(SidebarFormField.Collapsed);

  if (value !== 'true' && value !== 'false') {
    return data({ error: 'Invalid sidebar state.' }, { status: 400 });
  }

  const collapsed = value === 'true';
  const headers = { 'Set-Cookie': await serializeSidebarCollapsed(collapsed) };

  // Without JS the toggle is a plain form post (a document request): send the visitor back.
  if (request.headers.get('Sec-Fetch-Dest') === 'document') {
    return redirect(safeRedirectPath(String(formData.get(SidebarFormField.From) ?? '')), { headers });
  }

  return data({ collapsed }, { headers });
}
