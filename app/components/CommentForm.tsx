import { useEffect, useRef, useState } from 'react';
import { useFetcher } from 'react-router';

import { CommentFormField } from '../enums/comment-form-field.enum';
import { StarRating } from './StarRating';
import { Button } from './Button';
import { cn } from '../lib/cn';
import { cardClassName } from './Card';
import { Textarea } from './Input';
import { ErrorMessage } from './PageStatus';

interface CommentFormProps {
  action: string;
  initialContent?: string;
  initialRating?: number;
  submitLabel: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function CommentForm({
  action,
  initialContent = '',
  initialRating = 0,
  submitLabel,
  onSuccess,
  onCancel,
}: CommentFormProps) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const [rating, setRating] = useState(initialRating);
  const [content, setContent] = useState(initialContent);
  const wasSubmitting = useRef(false);

  useEffect(() => {
    if (fetcher.state === 'submitting') {
      wasSubmitting.current = true;

      return;
    }

    if (fetcher.state === 'idle' && wasSubmitting.current) {
      wasSubmitting.current = false;
      if (fetcher.data && !fetcher.data.error) {
        setContent(initialContent);
        setRating(initialRating);
        onSuccess?.();
      }
    }
  }, [fetcher.state, fetcher.data, initialContent, initialRating, onSuccess]);

  const pending = fetcher.state !== 'idle';
  const error = fetcher.data?.error;

  return (
    <fetcher.Form method="post" action={action} className={cn(cardClassName, 'flex flex-col gap-3 p-4')}>
      {error && <ErrorMessage message={error} />}

      <Textarea
        name={CommentFormField.Content}
        required
        rows={3}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Share your thoughts..."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <StarRating value={rating} onChange={setRating} />
          <input type="hidden" name={CommentFormField.Rating} value={rating || ''} />
          <p className="mt-1 text-xs text-foreground-faint">Select a rating (required)</p>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" disabled={pending || rating === 0}>
            {pending ? 'Saving…' : submitLabel}
          </Button>
        </div>
      </div>
    </fetcher.Form>
  );
}
