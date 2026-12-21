// Controller defaults.
export const DEFAULT_DEBOUNCE_MS = 250;
export const DEFAULT_MIN_LENGTH = 1;
export const DEFAULT_CACHE_MAX_ENTRIES = 50;

// Dropdown layout.
export const DEFAULT_OPTION_HEIGHT_PX = 44;
export const DEFAULT_MAX_LIST_HEIGHT_PX = 320;
export const LIST_OVERSCAN = 5;

// User-facing wording (one source for the visible row and the screen-reader live region).
export const AutocompleteMessage = {
  Searching: 'Searching...',
  Offline: "You're offline. We'll search again when you're back online.",
  LoadFailed: 'Could not load results.',
  NoResults: 'No results found.',
} as const;

export function resultsAvailableMessage(count: number): string {
  return `${count} result${count === 1 ? '' : 's'} available`;
}
