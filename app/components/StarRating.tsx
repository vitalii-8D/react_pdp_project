import { useState } from 'react';

import { cn } from '../lib/cn';
import { Icons } from './Icons';

const STARS = [1, 2, 3, 4, 5];

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  readOnly?: boolean;
}

export function StarRating({ value, onChange, readOnly }: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null);
  const interactive = !readOnly && !!onChange;
  const displayValue = hover ?? value;

  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHover(null)}>
      {STARS.map((star) => {
        const filled = star <= displayValue;
        const starClassName = cn('size-5', filled ? 'text-rating' : 'text-foreground-disabled');

        if (!interactive) {
          return <Icons.Star key={star} className={starClassName} />;
        }

        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHover(star)}
            onClick={() => onChange(star)}
            className="cursor-pointer rounded-sm outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={`Rate ${star} out of 5`}
          >
            <Icons.Star className={starClassName} />
          </button>
        );
      })}
    </div>
  );
}
