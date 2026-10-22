import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import type { ChatAttachmentEntity } from '../lib/types';
import { Icons } from './Icons';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const bubbleStyles = cva('max-w-3/4 rounded-2xl px-4 py-2 text-sm', {
  variants: {
    kind: {
      own: 'border border-brand-muted bg-brand-subtle text-brand-ink',
      other: 'bg-surface-muted text-foreground-body',
      announcement: 'border border-announcement-accent bg-announcement-subtle text-announcement',
    },
  },
});

interface ChatMessageBubbleProps {
  isOwn: boolean;
  isAnnouncement: boolean;
  author: string;
  children: ReactNode;
}

// Shared by the Socket.IO (ChatWindow) and graphql-ws (ChatWindowV2) rooms; each window passes the
// message body (text, attachments) as children.
export function ChatMessageBubble({ isOwn, isAnnouncement, author, children }: ChatMessageBubbleProps) {
  const kind = isAnnouncement ? 'announcement' : isOwn ? 'own' : 'other';

  return (
    <div className={cn('flex flex-col cv-auto-sm', isOwn ? 'items-end' : 'items-start')}>
      <div className={bubbleStyles({ kind })}>
        {isAnnouncement && <p className="mb-1 text-xs font-bold tracking-wide uppercase">Announcement</p>}
        {children}
      </div>
      <span className="mt-1 text-xs text-foreground-faint">{isOwn ? 'You' : author}</span>
    </div>
  );
}

export function ChatAttachment({ attachment, isOwn }: { attachment: ChatAttachmentEntity; isOwn: boolean }) {
  if (attachment.mimeType.startsWith('image/')) {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer" className="block">
        <img
          src={attachment.url}
          alt={attachment.originalFileName}
          className="max-h-48 w-auto rounded-xl border border-border object-contain"
        />
      </a>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      download={attachment.originalFileName}
      className={cn(
        'flex max-w-60 items-center gap-2 rounded-xl border px-3 py-2 text-sm',
        isOwn
          ? 'border-brand-accent bg-brand-subtle/50 text-brand-ink'
          : 'border-border bg-surface text-foreground-secondary',
      )}
    >
      <Icons.Download className="size-4 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{attachment.originalFileName}</span>
        <span className="block text-xs text-foreground-faint">{formatFileSize(attachment.sizeBytes)}</span>
      </span>
    </a>
  );
}
