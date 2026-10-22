import { useEffect, useState } from 'react';
import { useFetcher } from 'react-router';

import { ChatFormField } from '../enums/chat-form-field.enum';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { paths } from '../lib/paths';
import { MIN_QUERY_LENGTH } from '../lib/search-constants';
import type { UserEntity } from '../lib/types';
import { Input } from './Input';

const DEBOUNCE_MS = 300;

interface SearchFetcherData {
  query: string;
  users: UserEntity[];
  error?: string;
}

interface UserSearchProps {
  searchAction?: string;
  startDmAction?: string;
}

export function UserSearch({
  searchAction = paths.chatUsersSearch(),
  startDmAction = paths.chatStartDm(),
}: UserSearchProps) {
  const [query, setQuery] = useState('');
  const searchFetcher = useFetcher<SearchFetcherData>();
  const startDmFetcher = useFetcher<{ error?: string }>();

  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, DEBOUNCE_MS);
  const canSearch = debouncedQuery.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (canSearch) {
      searchFetcher.load(`${searchAction}?q=${encodeURIComponent(debouncedQuery)}`);
    }
    // fetcher identity changes every render by design; only re-run when the query settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  // `searchFetcher.data` outlives the query it was loaded for - only show it while it still matches
  // what is typed, so typing a new query never flashes a stale list.
  const isCurrent = canSearch && debouncedQuery === trimmedQuery && searchFetcher.data?.query === trimmedQuery;
  const results = isCurrent ? (searchFetcher.data?.users ?? []) : [];
  const isSearching = searchFetcher.state === 'loading' || debouncedQuery !== trimmedQuery;
  const error = (isCurrent ? searchFetcher.data?.error : undefined) ?? startDmFetcher.data?.error;

  function handleSelect(userId: string) {
    startDmFetcher.submit({ [ChatFormField.UserId]: userId }, { method: 'post', action: startDmAction });
  }

  return (
    <div>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search users to message (type at least 3 letters)..."
      />

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {trimmedQuery.length >= MIN_QUERY_LENGTH && (
        <div className="mt-2 overflow-hidden rounded-xl border border-border">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-foreground-faint">
              {isSearching ? 'Searching...' : 'No users found.'}
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {results.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(user.id)}
                    disabled={startDmFetcher.state !== 'idle'}
                    className="w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-surface-subtle disabled:opacity-60"
                  >
                    <span className="font-semibold text-foreground-body">{user.name}</span>
                    <span className="ml-2 text-foreground-faint">{user.email}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
