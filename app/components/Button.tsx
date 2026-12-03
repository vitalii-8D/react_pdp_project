import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '../lib/cn';

export const buttonStyles = cva(
  [
    'inline-flex items-center justify-center font-semibold transition-all',
    'outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2',
    'active:scale-98 disabled:cursor-not-allowed disabled:opacity-60',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-brand-solid text-white shadow-md shadow-brand-muted hover:bg-brand-solid-strong hover:shadow-lg',
        secondary: 'text-foreground-muted hover:bg-surface-subtle',
        ghost: 'text-foreground-muted hover:bg-surface-subtle hover:text-brand',
        chip: 'border border-brand-muted bg-brand-subtle text-brand-strong hover:border-brand-accent hover:bg-brand-muted',
        danger: 'text-danger-soft hover:bg-danger-subtle hover:text-danger-strong',
        'danger-solid': 'bg-danger-soft text-white hover:bg-danger',
      },
      size: {
        sm: 'rounded-lg px-3 py-1.5 text-xs',
        md: 'rounded-xl px-4 py-2 text-sm',
        lg: 'rounded-xl px-5 py-2.5 text-sm',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonStyles> {}

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
