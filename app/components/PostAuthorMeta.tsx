import { avatarUrl } from '../lib/images';
import { formatDate } from '../lib/format';
import type { PostAuthor } from '../lib/types';

interface PostAuthorMetaProps {
  author: PostAuthor;
  createdAt: string;
  readingTimeMinutes?: number;
  viewCount?: number;
}

export function PostAuthorMeta({ author, createdAt, readingTimeMinutes, viewCount }: PostAuthorMetaProps) {
  return (
    <div className="flex items-center gap-3">
      <img
        className="size-10 rounded-full object-cover ring-2 ring-border-subtle"
        src={author.avatar?.url ?? avatarUrl(author.id)}
        alt={author.name}
      />
      <div>
        <p className="text-sm font-bold text-foreground">{author.name}</p>
        <p className="text-xs text-foreground-faint">
          {formatDate(createdAt)}
          {readingTimeMinutes !== undefined && <> · {readingTimeMinutes} min read</>}
          {viewCount !== undefined && <> · {viewCount} views</>}
        </p>
      </div>
    </div>
  );
}
