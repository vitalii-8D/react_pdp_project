import { cn } from '../lib/cn';

// Inline error for a part of the page whose data failed to load, so the rest of the page (filters,
// the post itself, ...) still renders instead of falling through to the route's ErrorBoundary.
export function ErrorMessage({ message, className }: { message: string; className?: string }) {
  return (
    <p
      className={cn('rounded-xl border border-danger-muted bg-danger-subtle px-4 py-3 text-sm text-danger', className)}
    >
      {message}
    </p>
  );
}
