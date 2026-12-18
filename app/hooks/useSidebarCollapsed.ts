import { useFetchers, useRouteLoaderData } from 'react-router';

import { SidebarFormField } from '../enums/sidebar.enum';
import { paths } from '../lib/paths';

// Whether the sidebar should be collapsed right now: the newest in-flight toggle submission (optimistic,
// so the rail animates instantly), else the cookie value from the app-layout loader.
export function useSidebarCollapsed(): boolean {
  const layoutData = useRouteLoaderData<{ sidebarCollapsed: boolean }>('routes/app-layout');
  const fetchers = useFetchers();
  const pending = fetchers.filter((fetcher) => fetcher.formAction === paths.sidebar() && fetcher.formData).at(-1);
  const pendingValue = pending?.formData?.get(SidebarFormField.Collapsed);

  if (pendingValue === 'true' || pendingValue === 'false') {
    return pendingValue === 'true';
  }

  return layoutData?.sidebarCollapsed ?? false;
}
