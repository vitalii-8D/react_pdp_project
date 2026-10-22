import type { ComponentProps } from 'react';

import { cn } from '../lib/cn';

export const cardClassName = 'bg-surface rounded-2xl border border-border shadow-sm';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(cardClassName, className)} {...props} />;
}
