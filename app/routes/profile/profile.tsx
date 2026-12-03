import { Link, useFetcher } from 'react-router';

import type { Route } from './+types/profile';
import { requireUserFromContext } from '../../lib/auth.server';
import { myTransactionsQuery } from '../../lib/graphql/payments.server';
import { avatarUrl } from '../../lib/images';
import { paths } from '../../lib/paths';
import { Icons } from '../../components/Icons';
import { Badge, type BadgeTone } from '../../components/Badge';
import { Card } from '../../components/Card';
import { cn } from '../../lib/cn';
import { Button, buttonStyles } from '../../components/Button';
import { PaymentTransactionStatus } from '../../enums/payment-status.enum';
import type { PaymentTransactionEntity } from '../../lib/types';

export async function loader({ request, context }: Route.LoaderArgs) {
  const { token, user } = await requireUserFromContext(request, context);
  const transactions = await myTransactionsQuery(token);

  return { user, transactions };
}

const STATUS_TONE: Record<PaymentTransactionStatus, BadgeTone> = {
  [PaymentTransactionStatus.Succeeded]: 'success',
  [PaymentTransactionStatus.Pending]: 'warning',
  [PaymentTransactionStatus.Failed]: 'danger',
  [PaymentTransactionStatus.Refunded]: 'neutral',
};

const STATUS_LABEL: Record<PaymentTransactionStatus, string> = {
  [PaymentTransactionStatus.Succeeded]: 'Paid',
  [PaymentTransactionStatus.Pending]: 'Pending',
  [PaymentTransactionStatus.Failed]: 'Failed',
  [PaymentTransactionStatus.Refunded]: 'Refunded',
};

function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(amount / 100);
}

function TransactionRow({ transaction }: { transaction: PaymentTransactionEntity }) {
  const fetcher = useFetcher<{ error?: string }>();
  const refundError = fetcher.state === 'idle' ? fetcher.data?.error : undefined;
  const canRefund = transaction.status === PaymentTransactionStatus.Succeeded;

  return (
    <div className="flex items-center justify-between gap-4 border-b border-border-subtle py-3 last:border-0">
      <div className="min-w-0 text-left">
        <p className="truncate text-sm font-semibold text-foreground-body">{transaction.post.title}</p>
        <p className="mt-0.5 text-xs text-foreground-faint">{new Date(transaction.createdAt).toLocaleDateString()}</p>
        {transaction.status === PaymentTransactionStatus.Failed && transaction.failureReason && (
          <p className="mt-0.5 text-xs text-danger-soft">{transaction.failureReason}</p>
        )}
        {refundError && <p className="mt-0.5 text-xs text-danger-soft">{refundError}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-sm font-bold text-foreground-body">
          {formatAmount(transaction.amount, transaction.currency)}
        </span>
        <Badge tone={STATUS_TONE[transaction.status]}>{STATUS_LABEL[transaction.status]}</Badge>
        {canRefund && (
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={fetcher.state !== 'idle'}
            onClick={() =>
              fetcher.submit(null, { method: 'post', action: paths.profileTransactionRefund(transaction.id) })
            }
          >
            {fetcher.state !== 'idle' ? 'Refunding…' : 'Refund'}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Profile({ loaderData }: Route.ComponentProps) {
  const { user, transactions } = loaderData;

  return (
    <div className="flex max-w-xl flex-col gap-section">
      <Card className="p-8 text-center">
        <img
          src={user.avatar?.url ?? avatarUrl(user.id)}
          alt={user.name}
          className="mx-auto size-24 rounded-full object-cover ring-4 ring-brand-subtle"
        />
        <h1 className="mt-4 text-title text-foreground">{user.name}</h1>
        <p className="text-foreground-subtle">{user.email}</p>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-left">
          <div className="rounded-xl bg-surface-subtle p-4">
            <dt className="text-xs font-semibold text-foreground-faint uppercase">Age</dt>
            <dd className="mt-1 text-sm font-bold text-foreground-body">{user.age ?? '—'}</dd>
          </div>
          <div className="rounded-xl bg-surface-subtle p-4">
            <dt className="text-xs font-semibold text-foreground-faint uppercase">Role</dt>
            <dd className="mt-1 text-sm font-bold text-foreground-body capitalize">{user.role.toLowerCase()}</dd>
          </div>
        </dl>

        <Link to={paths.profileEdit()} className={cn(buttonStyles({ size: 'lg' }), 'mt-6')}>
          <Icons.Edit />
          Edit Profile
        </Link>
      </Card>

      <Card className="p-8">
        <h2 className="mb-4 text-lg font-black text-foreground">Transactions</h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-foreground-faint">No payments yet.</p>
        ) : (
          <div>
            {transactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
