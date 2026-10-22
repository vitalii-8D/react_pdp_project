import type { CommentEntity } from '../lib/types';
import { CommentItem } from './CommentItem';

interface CommentListProps {
  comments: CommentEntity[];
  postId: string;
  currentUserId?: string;
}

export function CommentList({ comments, postId, currentUserId }: CommentListProps) {
  return (
    <div>
      <h2 className="mb-2 text-lg font-bold text-foreground">Comments ({comments.length})</h2>
      {comments.length === 0 ? (
        <p className="text-sm text-foreground-faint">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        <div>
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} postId={postId} currentUserId={currentUserId} />
          ))}
        </div>
      )}
    </div>
  );
}
