import { useVirtualizer } from '@tanstack/react-virtual';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { useAutocomplete } from '../hooks/use-autocomplete';
import { AutocompleteStatus, StatusTone } from '../enums/autocomplete-status.enum';
import { KeyboardKey } from '../enums/keyboard-key.enum';
import {
  AutocompleteMessage,
  DEFAULT_MAX_LIST_HEIGHT_PX,
  DEFAULT_OPTION_HEIGHT_PX,
  LIST_OVERSCAN,
  resultsAvailableMessage,
} from '../lib/autocomplete/constants';
import type { AutocompleteState } from '../lib/autocomplete/controller';
import type { QueryCache } from '../lib/autocomplete/query-cache';
import { cn } from '../lib/cn';
import { MIN_QUERY_LENGTH } from '../lib/search-constants';
import { Button } from './Button';
import { Input } from './Input';

export interface OptionRenderState {
  highlighted: boolean;
  // The text the results were fetched for.
  query: string;
}

export interface AutocompleteProps<T> {
  // Accessible name of the combobox and of its list (there is no visible label by default).
  label: string;
  // Any endpoint: receives the normalized query and an AbortSignal to forward to fetch().
  fetchResults: (query: string, signal: AbortSignal) => Promise<readonly T[]>;
  getKey: (item: T) => string;
  // Plain-text form of an item: written into the input on select and read by screen readers.
  getLabel: (item: T) => string;
  // Visual content of one row. The row itself (role, id, highlight, positioning) is owned by
  // the component so the accessibility contract can't be broken by a custom renderer.
  renderOption: (item: T, state: OptionRenderState) => ReactNode;
  onSelect?: (item: T) => void;
  // Fires on every edit of the text, e.g. to invalidate a value that was chosen earlier.
  onInputChange?: (value: string) => void;
  defaultValue?: string;
  placeholder?: string;
  // Submits the text with a surrounding <form>.
  name?: string;
  id?: string;
  // `debounceMs`, `minLength` and `cache` are read on mount only; give the component a `key` to change them.
  debounceMs?: number;
  minLength?: number;
  cache?: QueryCache<T>;
  // Empty the input after a selection instead of showing the chosen label.
  clearOnSelect?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
  // Rows are measured, so this is only the first guess used before they render.
  estimatedOptionHeight?: number;
  maxListHeight?: number;
  className?: string;
}

interface StatusMessage {
  text: string;
  tone: StatusTone;
  retryable: boolean;
}

// One wording for both the visible row and the screen-reader live region.
function describeStatus<T>({ status, results, error }: AutocompleteState<T>, emptyMessage: string): StatusMessage {
  switch (status) {
    case AutocompleteStatus.Loading:
      return { text: AutocompleteMessage.Searching, tone: StatusTone.Neutral, retryable: false };
    case AutocompleteStatus.Offline:
      return { text: AutocompleteMessage.Offline, tone: StatusTone.Neutral, retryable: true };
    case AutocompleteStatus.Error:
      return { text: error ?? AutocompleteMessage.LoadFailed, tone: StatusTone.Danger, retryable: true };
    default:
      return {
        text: results.length === 0 ? emptyMessage : resultsAvailableMessage(results.length),
        tone: StatusTone.Neutral,
        retryable: false,
      };
  }
}

// An accessible, virtualized async combobox (ARIA 1.2 "list autocomplete" pattern: focus stays in
// the input, `aria-activedescendant` points at the highlighted option).
export function Autocomplete<T>({
  label,
  fetchResults,
  getKey,
  getLabel,
  renderOption,
  onSelect,
  onInputChange,
  defaultValue = '',
  placeholder,
  name,
  id,
  debounceMs,
  minLength = MIN_QUERY_LENGTH,
  cache,
  clearOnSelect = false,
  disabled,
  emptyMessage = AutocompleteMessage.NoResults,
  estimatedOptionHeight = DEFAULT_OPTION_HEIGHT_PX,
  maxListHeight = DEFAULT_MAX_LIST_HEIGHT_PX,
  className,
}: AutocompleteProps<T>) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const listId = `${baseId}-listbox`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const [inputValue, setInputValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  // The highlight remembers which results array it belongs to, so a new result set (or a cache
  // hit for another query) starts with nothing highlighted - without an effect to reset it.
  const [highlight, setHighlight] = useState<{ results: readonly T[] | null; index: number }>({
    results: null,
    index: -1,
  });
  const scrollRef = useRef<HTMLDivElement>(null);

  const { state, setQuery, retry } = useAutocomplete<T>(fetchResults, { debounceMs, minLength, cache });
  const { results, status } = state;
  const activeIndex = highlight.results === results ? highlight.index : -1;
  const showPopup = open && status !== AutocompleteStatus.Idle;

  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimatedOptionHeight,
    overscan: LIST_OVERSCAN,
    // Lets the first rows render before layout is measured (SSR, tests).
    initialRect: { width: 0, height: maxListHeight },
  });

  function moveHighlight(index: number) {
    setHighlight({ results, index });
    virtualizer.scrollToIndex(index);
  }

  function select(item: T) {
    setInputValue(clearOnSelect ? '' : getLabel(item));
    setOpen(false);
    setHighlight({ results: null, index: -1 });

    if (clearOnSelect) {
      setQuery('');
    }

    onSelect?.(item);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case KeyboardKey.ArrowDown: {
        event.preventDefault();

        if (!showPopup) {
          setOpen(true);

          return;
        }

        if (results.length > 0) {
          moveHighlight(activeIndex + 1 >= results.length ? 0 : activeIndex + 1);
        }

        return;
      }
      case KeyboardKey.ArrowUp: {
        event.preventDefault();

        if (!showPopup) {
          setOpen(true);

          return;
        }

        if (results.length > 0) {
          moveHighlight(activeIndex <= 0 ? results.length - 1 : activeIndex - 1);
        }

        return;
      }
      case KeyboardKey.Enter: {
        // Only swallow Enter when it picks an option, so it still submits a surrounding form otherwise.
        if (showPopup && activeIndex >= 0 && results[activeIndex] !== undefined) {
          event.preventDefault();
          select(results[activeIndex]);
        }

        return;
      }
      case KeyboardKey.Escape: {
        if (showPopup) {
          // First Escape closes the list, a second one clears the text (APG combobox behaviour).
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        } else if (inputValue) {
          event.preventDefault();
          event.stopPropagation();
          handleChange('');
        }

        return;
      }
      case KeyboardKey.Tab: {
        setOpen(false);

        return;
      }
    }
  }

  function handleChange(value: string) {
    setInputValue(value);
    setOpen(true);
    setHighlight({ results: null, index: -1 });
    setQuery(value);
    onInputChange?.(value);
  }

  const statusMessage = describeStatus(state, emptyMessage);

  return (
    <div className={cn('relative', className)}>
      <Input
        id={baseId}
        name={name}
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={showPopup}
        aria-controls={showPopup && results.length > 0 ? listId : undefined}
        aria-activedescendant={showPopup && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        autoComplete="off"
        value={inputValue}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          // Reopen only if the results on hand are for exactly the text that is in the input.
          if (status !== AutocompleteStatus.Idle && state.query === inputValue.trim()) {
            setOpen(true);
          }
        }}
        onBlur={() => setOpen(false)}
      />

      <div aria-live="polite" role="status" className="sr-only">
        {showPopup ? statusMessage.text : ''}
      </div>

      {showPopup && (
        <div
          // Keep focus in the input when the list (or its scrollbar) is pressed - no blur timers needed.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
        >
          {results.length > 0 ? (
            <div ref={scrollRef} className="overflow-y-auto" style={{ maxHeight: maxListHeight }}>
              <ul
                id={listId}
                role="listbox"
                aria-label={label}
                className="relative w-full"
                style={{ height: virtualizer.getTotalSize() }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const item = results[virtualRow.index];
                  const highlighted = virtualRow.index === activeIndex;

                  return (
                    <li
                      key={getKey(item)}
                      id={optionId(virtualRow.index)}
                      ref={virtualizer.measureElement}
                      data-index={virtualRow.index}
                      role="option"
                      aria-selected={highlighted}
                      aria-setsize={results.length}
                      aria-posinset={virtualRow.index + 1}
                      onClick={() => select(item)}
                      onMouseMove={() => {
                        if (!highlighted) {
                          setHighlight({ results, index: virtualRow.index });
                        }
                      }}
                      className="absolute top-0 left-0 w-full cursor-pointer border-b border-border-subtle aria-selected:bg-surface-subtle"
                      style={{ transform: `translateY(${virtualRow.start}px)` }}
                    >
                      {renderOption(item, { highlighted, query: state.query })}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-foreground-faint">
              <span className={cn(statusMessage.tone === StatusTone.Danger && 'text-danger')}>
                {statusMessage.text}
              </span>
              {statusMessage.retryable && (
                <Button type="button" variant="secondary" size="sm" onClick={retry}>
                  Retry
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
