import { isRouteErrorResponse, Outlet } from 'react-router';
import type { ShouldRevalidateFunctionArgs } from 'react-router';

import type { Route } from './+types/app-layout';
import { authMiddleware, getOptionalUserFromContext } from '../lib/auth.server';
import { getSidebarCollapsed } from '../lib/sidebar.server';
import { getStripePublishableKey } from '../lib/stripe.server';
import { paths } from '../lib/paths';
import { AppShell } from '../components/AppShell';

export const middleware: Route.MiddlewareFunction[] = [authMiddleware];

export async function loader({ context, request }: Route.LoaderArgs) {
  const { user } = getOptionalUserFromContext(context);

  return {
    user,
    stripePublishableKey: getStripePublishableKey(),
    sidebarCollapsed: await getSidebarCollapsed(request),
  };
}

// The sidebar toggle submits with defaultShouldRevalidate: false so page loaders are skipped; this layout
// loader opts back in so the cookie value it returns catches up with the optimistic UI.
export function shouldRevalidate({ formAction, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (formAction === paths.sidebar()) {
    return true;
  }

  return defaultShouldRevalidate;
}

export default function AppLayout({ loaderData }: Route.ComponentProps) {
  return (
    <AppShell user={loaderData.user}>
      <Outlet />
    </AppShell>
  );
}

export function ErrorBoundary({ error, loaderData }: Route.ErrorBoundaryProps) {
  let message = 'Something went wrong';
  let details = 'An unexpected error occurred. Please try again.';

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? 'Not found' : `Error ${error.status}`;
    details = (typeof error.data === 'string' && error.data) || error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }

  return (
    <AppShell user={loaderData?.user}>
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-title text-foreground">{message}</h1>
        <p className="mt-2 text-foreground-subtle">{details}</p>
      </div>
    </AppShell>
  );
}
