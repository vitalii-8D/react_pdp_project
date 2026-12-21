import { AutocompleteStatus } from '../../enums/autocomplete-status.enum';
import { NetworkError } from '../fetch-json';
import { AutocompleteMessage, DEFAULT_DEBOUNCE_MS, DEFAULT_MIN_LENGTH } from './constants';
import { QueryCache } from './query-cache';

export interface AutocompleteState<T> {
  // The (trimmed) query the fields below belong to. `results` is always for this query.
  query: string;
  results: readonly T[];
  status: AutocompleteStatus;
  error?: string;
}

export interface AutocompleteControllerOptions<T> {
  // Called with the *normalized* query (the cache key), so what is cached is exactly what was asked.
  fetchResults: (query: string, signal: AbortSignal) => Promise<readonly T[]>;
  // Quiet time after the last keystroke before a request is sent.
  debounceMs?: number;
  // Shorter queries are "idle": nothing is searched, nothing is shown.
  minLength?: number;
  // Cache key. Defaults to trim + lowercase, so "Foo " and "foo" share one entry.
  normalize?: (raw: string) => string;
  // Pass a cache to share history between instances; otherwise each controller gets its own.
  cache?: QueryCache<T>;
  isOnline?: () => boolean;
}

export interface AutocompleteController<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => AutocompleteState<T>;
  setQuery: (raw: string) => void;
  // Re-runs the current query right away (after an error, or when connectivity returns).
  retry: () => void;
  // Cancels the timer and any in-flight request. The controller stays usable afterwards.
  destroy: () => void;
}

const NO_RESULTS: readonly never[] = [];

const defaultNormalize = (raw: string) => raw.trim().toLowerCase();

const defaultIsOnline = () => typeof navigator === 'undefined' || navigator.onLine;

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : AutocompleteMessage.LoadFailed;
}

// The framework-agnostic heart of the autocomplete: debounce, cache, and "only the latest query
// may ever write results". React only subscribes to it (see useAutocomplete).
//
// Three layers keep a late response from overwriting the current query:
//   1. a new query aborts the in-flight request (the network layer stops caring),
//   2. every request remembers its sequence number and is dropped if a newer query exists
//      (this still holds when `fetchResults` ignores the AbortSignal),
//   3. `results` in the state always belong to `state.query`; on a cache miss they are emptied
//      immediately instead of keeping the previous query's list on screen.
export function createAutocompleteController<T>({
  fetchResults,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  minLength = DEFAULT_MIN_LENGTH,
  normalize = defaultNormalize,
  cache = new QueryCache<T>(),
  isOnline = defaultIsOnline,
}: AutocompleteControllerOptions<T>): AutocompleteController<T> {
  const listeners = new Set<() => void>();
  let state: AutocompleteState<T> = { query: '', results: NO_RESULTS, status: AutocompleteStatus.Idle };
  let currentKey = '';
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight: AbortController | undefined;

  function publish(next: AutocompleteState<T>) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function cancelPending() {
    clearTimeout(timer);
    timer = undefined;
    inFlight?.abort();
    inFlight = undefined;
  }

  async function run(key: string, requestSequence: number) {
    timer = undefined;
    const controller = new AbortController();
    inFlight = controller;

    try {
      const results = await fetchResults(key, controller.signal);

      // A response that arrived is valid data for `key` whatever the user did meanwhile, so keep
      // it: backspacing to that query later is then an instant cache hit.
      cache.set(key, results);

      if (requestSequence !== sequence) {
        return;
      }

      publish({ query: state.query, results, status: AutocompleteStatus.Success });
    } catch (error) {
      if (requestSequence !== sequence || controller.signal.aborted) {
        return;
      }

      if (!isOnline() || error instanceof NetworkError) {
        publish({ query: state.query, results: NO_RESULTS, status: AutocompleteStatus.Offline });

        return;
      }

      publish({ query: state.query, results: NO_RESULTS, status: AutocompleteStatus.Error, error: messageOf(error) });
    } finally {
      if (inFlight === controller) {
        inFlight = undefined;
      }
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot: () => state,

    setQuery(raw) {
      const key = normalize(raw);

      // Same meaning as before (e.g. a trailing space): keep the pending/in-flight work as is,
      // but keep `state.query` equal to what is in the input.
      if (key === currentKey) {
        if (raw.trim() !== state.query) {
          publish({ ...state, query: raw.trim() });
        }

        return;
      }

      currentKey = key;
      sequence += 1;
      cancelPending();
      const query = raw.trim();

      if (key.length < minLength) {
        publish({ query, results: NO_RESULTS, status: AutocompleteStatus.Idle });

        return;
      }

      const cached = cache.get(key);

      if (cached) {
        publish({ query, results: cached, status: AutocompleteStatus.Success });

        return;
      }

      if (!isOnline()) {
        publish({ query, results: NO_RESULTS, status: AutocompleteStatus.Offline });

        return;
      }

      publish({ query, results: NO_RESULTS, status: AutocompleteStatus.Loading });
      const requestSequence = sequence;
      timer = setTimeout(() => void run(key, requestSequence), debounceMs);
    },

    retry() {
      if (state.status !== AutocompleteStatus.Offline && state.status !== AutocompleteStatus.Error) {
        return;
      }

      sequence += 1;
      cancelPending();
      publish({ query: state.query, results: NO_RESULTS, status: AutocompleteStatus.Loading });
      void run(currentKey, sequence);
    },

    destroy() {
      sequence += 1;
      cancelPending();
    },
  };
}
