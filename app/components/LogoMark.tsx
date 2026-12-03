import { cva } from 'class-variance-authority';

import { cn } from '../lib/cn';

const logoMarkStyles = cva(
  'flex items-center justify-center rounded-xl bg-brand-solid text-white shadow-md shadow-brand-muted',
  {
    variants: {
      // The container and its icon scale together, so both sizes live in one variant.
      size: {
        sm: 'size-10 [&>svg]:size-6',
        lg: 'size-12 [&>svg]:size-7',
      },
    },
    defaultVariants: { size: 'sm' },
  },
);

interface LogoMarkProps {
  size?: 'sm' | 'lg';
  className?: string;
}

export function LogoMark({ size = 'sm', className }: LogoMarkProps) {
  return (
    <div className={cn(logoMarkStyles({ size }), className)}>
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2.5}
          d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777"
        />
      </svg>
    </div>
  );
}
