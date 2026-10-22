import { Link, redirect } from 'react-router';

import type { Route } from './+types/payments.success';
import { requireTokenFromContext } from '../../lib/auth.server';
import { transactionsForPostQuery } from '../../lib/graphql/payments.server';
import { PaymentTransactionStatus } from '../../enums/payment-status.enum';
import { paths } from '../../lib/paths';
import { Card } from '../../components/Card';
import { buttonStyles } from '../../components/Button';

export async function loader({ request, context }: Route.LoaderArgs) {
  const token = requireTokenFromContext(context);
  const url = new URL(request.url);
  const postId = url.searchParams.get('postId');

  if (!postId) {
    throw redirect(paths.myPosts());
  }

  // Stripe confirms payment asynchronously via webhook — this page just displays whatever the
  // webhook has already written to the transaction, it never checks or polls Stripe itself.
  // If the webhook hasn't landed yet, the transaction is still PENDING and the page says so.
  const transactions = await transactionsForPostQuery(token, postId);
  const latestTransaction = transactions[0];

  if (!latestTransaction) {
    return { postId, status: null as PaymentTransactionStatus | null, failureReason: undefined };
  }

  return {
    postId,
    status: latestTransaction.status,
    failureReason: latestTransaction.failureReason,
  };
}

export default function PaymentsSuccess({ loaderData }: Route.ComponentProps) {
  const { postId, status, failureReason } = loaderData;

  return (
    <div className="mx-auto max-w-xl">
      <Card className="p-8 text-center">
        {status === PaymentTransactionStatus.Succeeded && (
          <>
            <h1 className="text-title text-foreground">Payment successful</h1>
            <p className="mt-2 text-foreground-subtle">Your post has been published.</p>
          </>
        )}

        {status === PaymentTransactionStatus.Pending && (
          <>
            <h1 className="text-title text-foreground">Payment processing</h1>
            <p className="mt-2 text-foreground-subtle">
              We&apos;re still confirming your payment with Stripe — check back on My Posts shortly.
            </p>
          </>
        )}

        {status === PaymentTransactionStatus.Failed && (
          <>
            <h1 className="text-title text-foreground">Payment failed</h1>
            <p className="mt-2 text-foreground-subtle">{failureReason ?? 'Something went wrong with your payment.'}</p>
          </>
        )}

        {!status && (
          <>
            <h1 className="text-title text-foreground">No payment found</h1>
            <p className="mt-2 text-foreground-subtle">We couldn&apos;t find a payment attempt for this post.</p>
          </>
        )}

        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to={paths.myPosts()} className={buttonStyles({ size: 'lg' })}>
            Go to My Posts
          </Link>
          {status === PaymentTransactionStatus.Failed && postId && (
            <Link to={paths.myPostEdit(postId)} className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
              Back to Post
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
