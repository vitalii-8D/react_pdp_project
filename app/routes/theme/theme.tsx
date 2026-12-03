import { data, redirect } from 'react-router';

import type { Route } from './+types/theme';
import { ThemeFormField } from '../../enums/theme.enum';
import { safeRedirectPath } from '../../lib/safe-redirect';
import { isTheme, serializeTheme } from '../../lib/theme.server';

// Resource route (no default export), hit through the header toggle's fetcher.
// Deliberately public: it only sets a non-sensitive display cookie and must work for anonymous
// visitors and on the login page. No redirect, so the fetcher keeps the user where they are.
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const theme = formData.get(ThemeFormField.Theme);

  if (!isTheme(theme)) {
    return data({ error: 'Choose Light, Dark or System.' }, { status: 400 });
  }

  const headers = { 'Set-Cookie': await serializeTheme(theme) };

  // Without JS the toggle is a plain form post, i.e. a document request: send the visitor back.
  // A fetcher request is never a document request, so it keeps the page and gets data instead.
  if (request.headers.get('Sec-Fetch-Dest') === 'document') {
    return redirect(safeRedirectPath(String(formData.get(ThemeFormField.From) ?? '')), { headers });
  }

  return data({ theme }, { headers });
}
