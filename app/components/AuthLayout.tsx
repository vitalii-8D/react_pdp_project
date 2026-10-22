import { Link } from 'react-router';
import type { ReactNode } from 'react';

import { LogoMark } from './LogoMark';
import { safeRedirectPath } from '../lib/safe-redirect';

interface AuthLayoutProps {
  heading: string;
  subtitle: string;
  from: string;
  switchPrompt: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ heading, subtitle, from, switchPrompt, children }: AuthLayoutProps) {
  const backTo = safeRedirectPath(from);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <LogoMark size="lg" className="mx-auto mb-3" />
          <h1 className="text-title text-foreground">{heading}</h1>
          <p className="mt-1 text-sm text-foreground-subtle">{subtitle}</p>
        </div>

        {children}

        <p className="mt-6 text-center text-sm text-foreground-subtle">{switchPrompt}</p>

        <p className="mt-4 text-center text-sm">
          <Link
            to={backTo}
            className="font-semibold text-foreground-subtle hover:text-foreground-secondary hover:underline"
          >
            ← Back
          </Link>
        </p>
      </div>
    </div>
  );
}
