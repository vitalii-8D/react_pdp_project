import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The custom font-size tokens in app.css share the `text-*` prefix with color utilities; without
// registering them, `cn('text-foreground', 'text-display')` would treat both as one conflict group
// and drop one of them.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['2xs', 'display', 'title', 'label'] }],
    },
  },
});

// clsx for conditional classes + tailwind-merge so a caller's `className` reliably overrides a
// component's base classes (plain concatenation leaves both, and the CSS source order decides).
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
