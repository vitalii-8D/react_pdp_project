import { memo } from 'react';
import { Link } from 'react-router';

import { PostAuthorMeta } from './PostAuthorMeta';
import { CategoryList } from './CategoryList';
import { PostActionsBar } from './PostActionsBar';
import { Badge, type BadgeTone } from './Badge';
import { Card } from './Card';
import { paths } from '../lib/paths';
import { PostPaymentStatus } from '../enums/payment-status.enum';
import type { PostEntity } from '../lib/types';

const PAYMENT_STATUS_TONE: Record<PostPaymentStatus, BadgeTone> = {
  [PostPaymentStatus.Succeeded]: 'success',
  [PostPaymentStatus.Pending]: 'warning',
  [PostPaymentStatus.Failed]: 'danger',
  [PostPaymentStatus.Refunded]: 'neutral',
  [PostPaymentStatus.NotRequired]: 'neutral',
};

const PAYMENT_STATUS_LABEL: Record<PostPaymentStatus, string> = {
  [PostPaymentStatus.Succeeded]: 'Paid',
  [PostPaymentStatus.Pending]: 'Payment Pending',
  [PostPaymentStatus.Failed]: 'Payment Failed',
  [PostPaymentStatus.Refunded]: 'Refunded',
  [PostPaymentStatus.NotRequired]: '',
};

// Memoized: the feeds append "load more" pages with `setItems(prev => [...prev, ...more])`, which
// keeps existing `post` objects stable - so already-rendered cards skip re-rendering.
export const PostCard = memo(function PostCard({ post, currentUserId }: { post: PostEntity; currentUserId?: string }) {
  const isOwner = post.author.id === currentUserId;
  const coverImage = post.openGraphMetadata?.image;
  const showPaymentBadge = isOwner && post.paymentStatus !== PostPaymentStatus.NotRequired;

  return (
    <Card className="p-card-lg transition-all duration-300 cv-auto hover:border-border-strong hover:shadow-md">
      <Link to={paths.postDetail(post.id, post.slug)} prefetch="intent" className="block">
        <div className="mb-4 flex items-start justify-between">
          <PostAuthorMeta
            author={post.author}
            createdAt={post.createdAt}
            readingTimeMinutes={post.readingTimeMinutes}
            viewCount={post.viewCount}
          />

          <div className="flex items-center gap-2">
            {showPaymentBadge && (
              <Badge tone={PAYMENT_STATUS_TONE[post.paymentStatus]}>{PAYMENT_STATUS_LABEL[post.paymentStatus]}</Badge>
            )}
            {isOwner && <Badge tone="brand">Your Post</Badge>}
          </div>
        </div>

        <h2 className="mb-3 text-xl leading-tight font-bold text-foreground sm:text-2xl">{post.title}</h2>

        {coverImage && (
          <img
            src={coverImage}
            alt={post.openGraphMetadata?.imageAlt ?? post.title}
            className="mb-4 max-h-72 w-full rounded-xl object-cover dark:brightness-90"
          />
        )}

        <p className="mb-4 text-sm leading-relaxed whitespace-pre-line text-foreground-muted sm:text-base">
          {post.content}
        </p>

        <CategoryList categories={post.categories} />
      </Link>

      <PostActionsBar
        postId={post.id}
        postSlug={post.slug}
        postTitle={post.title}
        isOwner={isOwner}
        status={post.status}
        paymentStatus={post.paymentStatus}
      />
    </Card>
  );
});
