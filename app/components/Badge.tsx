import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '../lib/cn';

export const badgeStyles = cva('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', {
  variants: {
    tone: {
      neutral: 'border border-border bg-surface-subtle text-foreground-subtle',
      muted: 'border border-border bg-surface-muted text-foreground-subtle',
      plain: 'bg-surface-muted text-foreground-muted',
      brand: 'border border-brand-muted bg-brand-subtle text-brand-strong',
      success: 'border border-success-muted bg-success-subtle text-success',
      warning: 'border border-warning-muted bg-warning-subtle text-warning',
      danger: 'border border-danger-muted bg-danger-subtle text-danger-strong',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeStyles>['tone']>;

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeStyles>;

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badgeStyles({ tone }), className)} {...props} />;
}
