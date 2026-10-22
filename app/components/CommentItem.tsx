import { useState } from 'react';
import { useFetcher } from 'react-router';

import type { CommentEntity } from '../lib/types';
import { avatarUrl } from '../lib/images';
import { formatDate } from '../lib/format';
import { paths } from '../lib/paths';
import { Icons } from './Icons';
import { Button } from './Button';
import { StarRating } from './StarRating';
import { ConfirmDialog } from './ConfirmDialog';
import { CommentForm } from './CommentForm';

interface CommentItemProps {
  comment: CommentEntity;
  postId: string;
  currentUserId?: string;
}

export function CommentItem({ comment, postId, currentUserId }: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const deleteError = fetcher.state === 'idle' ? fetcher.data?.error : undefined;
  const isOwnComment = comment.author.id === currentUserId;

  if (isEditing) {
    return (
      <div className="border-b border-border-subtle py-4 last:border-0">
        <CommentForm
          action={paths.postCommentEdit(postId, comment.id)}
          initialContent={comment.content}
          initialRating={comment.rating}
          submitLabel="Save"
          onSuccess={() => setIsEditing(false)}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="border-b border-border-subtle py-4 last:border-0">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <img
            className="size-8 rounded-full object-cover ring-2 ring-border-subtle"
            src={comment.author.avatar?.url ?? avatarUrl(comment.author.id)}
            alt={comment.author.name}
          />
          <div>
            <p className="text-sm font-bold text-foreground">{comment.author.name}</p>
            <p className="text-xs text-foreground-faint">{formatDate(comment.createdAt)}</p>
          </div>
        </div>

        {isOwnComment && (
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
              <Icons.Edit />
              Edit
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              title="Delete comment"
            >
              <Icons.Delete />
            </Button>
          </div>
        )}
      </div>

      <div className="mt-2">
        <StarRating value={comment.rating} readOnly />
      </div>

      <p className="mt-2 text-sm whitespace-pre-line text-foreground-muted">{comment.content}</p>
      {deleteError && <p className="mt-1 text-xs text-danger">{deleteError}</p>}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this comment?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          fetcher.submit(null, {
            method: 'post',
            action: paths.postCommentDestroy(postId, comment.id),
          });
        }}
      />
    </div>
  );
}
