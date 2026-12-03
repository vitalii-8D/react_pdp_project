import { Link } from 'react-router';

import type { Route } from './+types/my-posts';
import { requireUserFromContext } from '../../lib/auth.server';
import { myPostsQuery } from '../../lib/graphql/posts.server';
import { paths } from '../../lib/paths';
import { PostCard } from '../../components/PostCard';
import { Icons } from '../../components/Icons';
import { buttonStyles } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { cn } from '../../lib/cn';

export async function loader({ request, context }: Route.LoaderArgs) {
  const { token, user } = await requireUserFromContext(request, context);
  const posts = await myPostsQuery(token);

  return { posts, currentUserId: user.id };
}

export default function MyPosts({ loaderData }: Route.ComponentProps) {
  const { posts, currentUserId } = loaderData;

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title="My Posts"
        description="Manage the posts you've written."
        actions={
          <Link to={paths.myPostsNew()} className={cn(buttonStyles({ size: 'lg' }), 'self-start')}>
            <Icons.Plus />
            Create Post
          </Link>
        }
      />

      {posts.length === 0 ? (
        <EmptyState title="You haven't written any posts yet.">
          <Link to={paths.myPostsNew()} className={cn(buttonStyles({ size: 'lg' }), 'mt-4')}>
            <Icons.Plus /> Create your first post
          </Link>
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-section">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={currentUserId} />
          ))}
        </div>
      )}
    </div>
  );
}
