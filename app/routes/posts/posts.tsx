import { useEffect, useState } from 'react';
import { Form, useFetcher, useSearchParams } from 'react-router';

import type { Route } from './+types/posts';
import { getOptionalUserFromContext } from '../../lib/auth.server';
import { searchPostsQuery, type SearchPostsResult } from '../../lib/graphql/posts.server';
import { categoriesQuery } from '../../lib/graphql/categories.server';
import { errorMessage } from '../../lib/graphql-client.server';
import { PostCard } from '../../components/PostCard';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { FieldLabel, fieldLabelClassName, Select } from '../../components/Input';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { ErrorMessage } from '../../components/PageStatus';
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll';
import { MIN_QUERY_LENGTH } from '../../lib/search-constants';
import type { SearchPostsInput } from '../../lib/types';

const READING_TIME_BUCKETS = [
  { label: 'Any length', value: '' },
  { label: 'Under 5 min', value: '5' },
  { label: 'Under 15 min', value: '15' },
];

function decodeCursor(cursor: string | null): string[] | undefined {
  if (!cursor) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(atob(cursor));

    return Array.isArray(parsed) ? (parsed as string[]) : undefined;
  } catch {
    return undefined;
  }
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { token, user } = getOptionalUserFromContext(context);
  const params = new URL(request.url).searchParams;

  const q = params.get('q') ?? '';
  const isQueryTooShort = q.length > 0 && q.length < MIN_QUERY_LENGTH;
  const categories = params.getAll('category');
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const maxReading = params.get('maxReading') ?? '';
  const cursor = params.get('cursor');
  const isCursorValid = Boolean(decodeCursor(cursor));

  const searchInput: SearchPostsInput = {
    ...(q && { query: q }),
    ...(categories.length > 0 && { categories }),
    ...((from || to) && {
      createdAt: { ...(from && { from }), ...(to && { to }) },
    }),
    ...(maxReading && { readingTime: { max: Number(maxReading) } }),
  };

  // A too-short `q` (e.g. typed straight into the URL) skips the search entirely instead of
  // sending a query the backend would reject or match too broadly.
  async function searchPosts(): Promise<{ result: SearchPostsResult; error?: string }> {
    if (isQueryTooShort) {
      return { result: { items: [], nextCursor: null } };
    }

    try {
      return { result: await searchPostsQuery(token, { ...searchInput, ...(isCursorValid && { cursor: cursor! }) }) };
    } catch (error) {
      // Shown inline under the filters (which still work) instead of replacing the whole page.
      return {
        result: { items: [], nextCursor: null },
        error: errorMessage(error, 'Could not load posts.'),
      };
    }
  }

  const [{ result, error }, allCategories] = await Promise.all([searchPosts(), categoriesQuery(token)]);

  return {
    result,
    error,
    // Identifies the filters (and viewer) a page of results belongs to - a "load more" response
    // that arrives after the filters changed is dropped instead of being appended to the new list.
    requestKey: `${JSON.stringify(searchInput)}:${user?.id ?? ''}`,
    allCategories,
    currentUserId: user?.id,
    filters: { q, categories, from, to, maxReading },
    isQueryTooShort,
  };
}

export default function Posts({ loaderData }: Route.ComponentProps) {
  const { result, error, requestKey, allCategories, currentUserId, filters, isQueryTooShort } = loaderData;
  const selectedCategories = new Set(filters.categories);

  const [searchParams] = useSearchParams();
  const fetcher = useFetcher<typeof loader>();

  const [items, setItems] = useState(result.items);
  const [nextCursor, setNextCursor] = useState(result.nextCursor);
  const [loadMoreError, setLoadMoreError] = useState<string | undefined>(undefined);

  const [queryDraft, setQueryDraft] = useState(filters.q);
  const trimmedQueryDraft = queryDraft.trim();
  const isSearchDisabled = trimmedQueryDraft.length > 0 && trimmedQueryDraft.length < MIN_QUERY_LENGTH;

  useEffect(() => {
    setItems(result.items);
    setNextCursor(result.nextCursor);
    setLoadMoreError(undefined);
  }, [result]);

  useEffect(() => {
    if (!fetcher.data || fetcher.state !== 'idle' || fetcher.data.requestKey !== requestKey) {
      return;
    }
    if (fetcher.data.error) {
      setLoadMoreError(fetcher.data.error);

      return;
    }
    setItems((prev) => [...prev, ...fetcher.data!.result.items]);
    setNextCursor(fetcher.data.result.nextCursor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetcher.data]);

  // A failed page stops the auto-loading - otherwise the still-visible sentinel would retry it in a loop.
  const canLoadMore = Boolean(nextCursor) && fetcher.state === 'idle' && !loadMoreError;
  const loadMore = () => {
    if (!nextCursor || fetcher.state !== 'idle') {
      return;
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('cursor', nextCursor);
    fetcher.load(`?${nextParams.toString()}`);
  };
  const sentinelRef = useInfiniteScroll(loadMore, canLoadMore);

  return (
    <div className="flex flex-col gap-section">
      <PageHeader title="Community Posts" description="Explore what other creators have shared." />

      <Card className="p-card">
        <Form
          method="get"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            if (isSearchDisabled) {
              event.preventDefault();
            }
          }}
        >
          <div className="flex flex-col gap-1">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="grow">
                <TextField
                  id="q"
                  label="Search"
                  name="q"
                  type="text"
                  value={queryDraft}
                  onChange={(event) => setQueryDraft(event.target.value)}
                  placeholder="Search title, content, author..."
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={isSearchDisabled}>
                  Search
                </Button>
              </div>
            </div>
            <p className="text-xs text-foreground-faint">Type at least 3 characters to search.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField id="from" label="From" name="from" type="date" defaultValue={filters.from} />
            <TextField id="to" label="To" name="to" type="date" defaultValue={filters.to} />
            <div>
              <FieldLabel htmlFor="maxReading">Reading time</FieldLabel>
              <Select id="maxReading" name="maxReading" defaultValue={filters.maxReading}>
                {READING_TIME_BUCKETS.map((bucket) => (
                  <option key={bucket.value} value={bucket.value}>
                    {bucket.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {allCategories.length > 0 && (
            <div>
              <p className={fieldLabelClassName}>Categories</p>
              <div className="flex flex-wrap gap-3">
                {allCategories.map((category) => (
                  <label key={category.id} className="inline-flex items-center gap-1.5 text-sm text-foreground-muted">
                    <input
                      type="checkbox"
                      name="category"
                      value={category.name}
                      defaultChecked={selectedCategories.has(category.name)}
                      className="rounded border-border-strong text-brand outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring"
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </Form>
      </Card>

      {error ? (
        <ErrorMessage message={error} />
      ) : items.length === 0 ? (
        <EmptyState title={isQueryTooShort ? 'Type at least 3 characters to search.' : 'No posts match your search.'} />
      ) : (
        <div className="flex flex-col gap-section">
          {items.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={currentUserId} />
          ))}
        </div>
      )}

      {loadMoreError && <ErrorMessage message={loadMoreError} />}
      <div ref={sentinelRef} />
      {fetcher.state !== 'idle' && <p className="py-2 text-center text-sm text-foreground-faint">Loading more…</p>}
    </div>
  );
}
