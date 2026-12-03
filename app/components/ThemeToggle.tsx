import { cva } from 'class-variance-authority';
import { useFetcher, useLocation } from 'react-router';

import { Icons } from './Icons';
import { ErrorMessage } from './PageStatus';
import { Theme, ThemeFormField } from '../enums/theme.enum';
import { useTheme } from '../hooks/useTheme';
import { paths } from '../lib/paths';

const optionStyles = cva(
  'flex size-8 items-center justify-center rounded-lg outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring',
  {
    variants: {
      selected: {
        true: 'bg-surface text-brand shadow-sm',
        false: 'text-foreground-subtle hover:text-foreground',
      },
    },
  },
);

const OPTIONS = [
  { value: Theme.Light, label: 'Light', icon: <Icons.Sun /> },
  { value: Theme.Dark, label: 'Dark', icon: <Icons.Moon /> },
  { value: Theme.System, label: 'System', icon: <Icons.Monitor /> },
];

// A plain form post, so it also works before hydration / without JS (the action then redirects back).
// defaultShouldRevalidate={false}: the page's own loaders don't re-run; the root loader opts back in.
export function ThemeToggle() {
  const fetcher = useFetcher<{ error?: string }>();
  const theme = useTheme();
  const location = useLocation();

  return (
    <fetcher.Form method="post" action={paths.theme()} defaultShouldRevalidate={false} className="relative">
      <input type="hidden" name={ThemeFormField.From} value={location.pathname + location.search} />
      <div role="group" aria-label="Theme" className="flex gap-0.5 rounded-xl bg-surface-muted p-0.5">
        {OPTIONS.map(({ value, label, icon }) => (
          <button
            key={value}
            type="submit"
            name={ThemeFormField.Theme}
            value={value}
            aria-pressed={theme === value}
            title={label}
            className={optionStyles({ selected: theme === value })}
          >
            {icon}
            <span className="sr-only">{label}</span>
          </button>
        ))}
      </div>
      {fetcher.data?.error && fetcher.state === 'idle' && (
        <ErrorMessage message={fetcher.data.error} className="absolute top-full right-0 z-40 mt-2 w-56" />
      )}
    </fetcher.Form>
  );
}
