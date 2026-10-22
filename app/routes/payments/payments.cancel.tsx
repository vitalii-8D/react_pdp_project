import { Link } from 'react-router';

import type { Route } from './+types/payments.cancel';
import { requireTokenFromContext } from '../../lib/auth.server';
import { paths } from '../../lib/paths';
import { Card } from '../../components/Card';
import { buttonStyles } from '../../components/Button';

export async function loader({ request, context }: Route.LoaderArgs) {
  requireTokenFromContext(context);
  const url = new URL(request.url);

  return { postId: url.searchParams.get('postId') };
}

export default function PaymentsCancel({ loaderData }: Route.ComponentProps) {
  const { postId } = loaderData;

  return (
    <div className="mx-auto max-w-xl">
      <Card className="p-8 text-center">
        <h1 className="text-title text-foreground">Payment cancelled</h1>
        <p className="mt-2 text-foreground-subtle">Your post hasn&apos;t been published. You can try again any time.</p>

        <div className="mt-6 flex items-center justify-center gap-3">
          {postId && (
            <Link to={paths.myPostEdit(postId)} className={buttonStyles({ size: 'lg' })}>
              Back to Post
            </Link>
          )}
          <Link to={paths.myPosts()} className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
            Go to My Posts
          </Link>
        </div>
      </Card>
    </div>
  );
}
