import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '../lib/cn';

export const inputStyles = cva(
  'w-full rounded-xl border px-4 py-2.5 text-sm outline-hidden focus:border-transparent focus:ring-2 disabled:opacity-60',
  {
    variants: {
      tone: {
        default: 'border-border focus:ring-focus-ring',
        announcement: 'border-announcement-accent focus:ring-announcement-ring',
      },
    },
    defaultVariants: { tone: 'default' },
  },
);

type InputStyleProps = VariantProps<typeof inputStyles>;

export function Input({ tone, className, ...props }: ComponentProps<'input'> & InputStyleProps) {
  return <input className={cn(inputStyles({ tone }), className)} {...props} />;
}

export function Textarea({ tone, className, ...props }: ComponentProps<'textarea'> & InputStyleProps) {
  return <textarea className={cn(inputStyles({ tone }), className)} {...props} />;
}

export function Select({ tone, className, ...props }: ComponentProps<'select'> & InputStyleProps) {
  return <select className={cn(inputStyles({ tone }), className)} {...props} />;
}

export const fieldLabelClassName = 'mb-1.5 block text-label text-foreground-secondary';

export function FieldLabel({ className, ...props }: ComponentProps<'label'>) {
  return <label className={cn(fieldLabelClassName, className)} {...props} />;
}
