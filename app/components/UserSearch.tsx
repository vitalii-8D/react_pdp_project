import { useFetcher } from 'react-router';

import { ChatFormField } from '../enums/chat-form-field.enum';
import { fetchJson } from '../lib/fetch-json';
import { paths } from '../lib/paths';
import { MIN_QUERY_LENGTH } from '../lib/search-constants';
import type { UserEntity } from '../lib/types';
import { Autocomplete } from './Autocomplete';

interface UserSearchProps {
  searchAction?: string;
  startDmAction?: string;
}

export function UserSearch({
  searchAction = paths.chatUsersSearch(),
  startDmAction = paths.chatStartDm(),
}: UserSearchProps) {
  const startDmFetcher = useFetcher<{ error?: string }>();

  async function fetchUsers(query: string, signal: AbortSignal) {
    const data = await fetchJson<{ users: UserEntity[]; error?: string }>(
      `${searchAction}?q=${encodeURIComponent(query)}`,
      signal,
    );

    // The loader reports a failed backend search in-band so the page keeps rendering.
    if (data.error) {
      throw new Error(data.error);
    }

    return data.users;
  }

  return (
    <div>
      <Autocomplete<UserEntity>
        label="Search users to message"
        placeholder="Search users to message (type at least 3 letters)..."
        minLength={MIN_QUERY_LENGTH}
        debounceMs={300}
        clearOnSelect
        disabled={startDmFetcher.state !== 'idle'}
        emptyMessage="No users found."
        fetchResults={fetchUsers}
        getKey={(user) => user.id}
        getLabel={(user) => user.name}
        onSelect={(user) =>
          startDmFetcher.submit({ [ChatFormField.UserId]: user.id }, { method: 'post', action: startDmAction })
        }
        renderOption={(user) => (
          <span className="block px-4 py-2.5 text-sm">
            <span className="font-semibold text-foreground-body">{user.name}</span>
            <span className="ml-2 text-foreground-faint">{user.email}</span>
          </span>
        )}
      />

      {startDmFetcher.data?.error && <p className="mt-2 text-sm text-danger">{startDmFetcher.data.error}</p>}
    </div>
  );
}
