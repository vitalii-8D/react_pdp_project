import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import {
  createAutocompleteController,
  type AutocompleteControllerOptions,
  type AutocompleteState,
} from '../lib/autocomplete/controller';

// Read once, on mount: changing these later has no effect (key the component to reset them).
export type AutocompleteConfig<T> = Omit<AutocompleteControllerOptions<T>, 'fetchResults'>;

// React binding for the autocomplete controller. The controller is created once per mount;
// `fetchResults` is the only live input - it is read through a ref so an inline function never
// recreates the controller (and never loses the cache). `config` is mount-only.
export function useAutocomplete<T>(
  fetchResults: AutocompleteControllerOptions<T>['fetchResults'],
  config: AutocompleteConfig<T> = {},
): {
  state: AutocompleteState<T>;
  setQuery: (raw: string) => void;
  retry: () => void;
} {
  const fetchRef = useRef(fetchResults);

  useEffect(() => {
    fetchRef.current = fetchResults;
  });

  const [controller] = useState(() =>
    createAutocompleteController<T>({
      ...config,
      fetchResults: (query, signal) => fetchRef.current(query, signal),
    }),
  );

  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);

  useEffect(() => {
    // Offline -> online: run the query the user is still looking at, no click needed.
    function handleOnline() {
      controller.retry();
    }

    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      controller.destroy();
    };
  }, [controller]);

  return { state, setQuery: controller.setQuery, retry: controller.retry };
}
