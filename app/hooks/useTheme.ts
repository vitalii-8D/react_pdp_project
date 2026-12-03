import { useFetchers, useRouteLoaderData } from 'react-router';

import { Theme, ThemeFormField } from '../enums/theme.enum';
import { paths } from '../lib/paths';

// The theme the UI should show right now: the newest in-flight toggle submission (optimistic, so the
// switch is instant), else the cookie value from the root loader. The root loader data is missing when
// the root loader itself failed, hence the System fallback.
export function useTheme(): Theme {
  const rootData = useRouteLoaderData<{ theme: Theme }>('root');
  const fetchers = useFetchers();
  const pending = fetchers.filter((fetcher) => fetcher.formAction === paths.theme() && fetcher.formData).at(-1);
  const pendingTheme = pending?.formData?.get(ThemeFormField.Theme);

  if (pendingTheme === Theme.Light || pendingTheme === Theme.Dark || pendingTheme === Theme.System) {
    return pendingTheme;
  }

  return rootData?.theme ?? Theme.System;
}
