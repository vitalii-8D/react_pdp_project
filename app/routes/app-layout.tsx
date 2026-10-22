import { isRouteErrorResponse, Outlet } from 'react-router';

import type { Route } from './+types/app-layout';
import { authMiddleware, getOptionalUserFromContext } from '../lib/auth.server';
import { getStripePublishableKey } from '../lib/stripe.server';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

export const middleware: Route.MiddlewareFunction[] = [authMiddleware];

export async function loader({ context }: Route.LoaderArgs) {
  const { user } = getOptionalUserFromContext(context);

  return { user, stripePublishableKey: getStripePublishableKey() };
}

export default function AppLayout({ loaderData }: Route.ComponentProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      <Header user={loaderData.user} />
      <main className="mx-auto w-full max-w-5xl grow px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <Footer />
    </div>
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
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      <Header user={loaderData?.user} />
      <main className="mx-auto w-full max-w-5xl grow px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl py-16 text-center">
          <h1 className="text-title text-foreground">{message}</h1>
          <p className="mt-2 text-foreground-subtle">{details}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
