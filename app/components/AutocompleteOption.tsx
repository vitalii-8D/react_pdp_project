import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

interface OptionContentProps {
  title: string;
  subtitle?: string;
  // Anything shown before the text: an avatar, an icon, a thumbnail.
  leading?: ReactNode;
  // When set, the part of `title` matching it is emphasised.
  query?: string;
}

function Highlighted({ text, query }: { text: string; query?: string }) {
  const needle = query?.trim().toLowerCase();
  const index = needle ? text.toLowerCase().indexOf(needle) : -1;

  if (!needle || index === -1) {
    return text;
  }

  return (
    <>
      {text.slice(0, index)}
      <mark className="bg-transparent font-bold text-brand">{text.slice(index, index + needle.length)}</mark>
      {text.slice(index + needle.length)}
    </>
  );
}

// Ready-made row content for `renderOption`: text only, with a subtitle, or with a leading image.
// Pages with a different shape just return their own JSX instead.
export function OptionContent({ title, subtitle, leading, query }: OptionContentProps) {
  return (
    <span className="flex items-center gap-3 px-4 py-2.5 text-sm">
      {leading}
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate font-semibold text-foreground-body')}>
          <Highlighted text={title} query={query} />
        </span>
        {subtitle && <span className="block truncate text-foreground-faint">{subtitle}</span>}
      </span>
    </span>
  );
}
