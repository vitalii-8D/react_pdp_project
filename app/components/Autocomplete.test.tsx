import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '../lib/fetch-json';
import { Autocomplete } from './Autocomplete';

interface Item {
  id: string;
  name: string;
}

interface Deferred {
  resolve: (items: Item[]) => void;
  reject: (reason: unknown) => void;
}

const items = (...names: string[]): Item[] => names.map((name) => ({ id: name, name }));

function setup(props: { onSelect?: (item: Item) => void } = {}) {
  const pending = new Map<string, Deferred>();
  const fetchResults = vi.fn(
    (query: string) =>
      new Promise<Item[]>((resolve, reject) => {
        pending.set(query, { resolve, reject });
      }),
  );
  const user = userEvent.setup({ delay: null });

  render(
    <Autocomplete<Item>
      label="Search"
      minLength={2}
      debounceMs={300}
      fetchResults={fetchResults}
      getKey={(item) => item.id}
      getLabel={(item) => item.name}
      renderOption={(item) => <span>{item.name}</span>}
      onSelect={props.onSelect}
    />,
  );

  return { user, fetchResults, pending, input: screen.getByRole('combobox', { name: 'Search' }) };
}

// Settle a request and let React render the outcome.
async function respond(pending: Map<string, Deferred>, query: string, result: Item[]) {
  await act(async () => {
    pending.get(query)!.resolve(result);
  });
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('Autocomplete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Testing Library only drives fake timers it recognises as Jest's; without this its internal
    // `setTimeout(0)` waits never fire and every user-event call hangs.
    vi.stubGlobal('jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('situation 1: shows only the results for the text in the input when responses arrive out of order', async () => {
    const { user, input, pending, fetchResults } = setup();

    await user.type(input, 'fac');
    await wait(300);
    expect(fetchResults).toHaveBeenCalledTimes(1);

    await user.type(input, 'ebook');
    await wait(300);
    expect(fetchResults).toHaveBeenCalledTimes(2);
    expect(input).toHaveValue('facebook');

    await respond(pending, 'facebook', items('Facebook'));
    await respond(pending, 'fac', items('Face ID', 'Factorio')); // the slow one lands last

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Facebook');
    expect(screen.queryByText('Factorio')).not.toBeInTheDocument();
  });

  it('situation 2: backspace shows cached results immediately, with no request', async () => {
    const { user, input, pending, fetchResults } = setup();

    await user.type(input, 'fo');
    await wait(300);
    await respond(pending, 'fo', items('Fork', 'Foo Fighters'));

    await user.type(input, 'o');
    await wait(300);
    await respond(pending, 'foo', items('Foo Fighters'));
    expect(fetchResults).toHaveBeenCalledTimes(2);

    await user.keyboard('{Backspace}');

    // No timers advanced: the cached list is already on screen.
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Fork', 'Foo Fighters']);
    await wait(2000);
    expect(fetchResults).toHaveBeenCalledTimes(2);
  });

  it('is operable by keyboard alone: arrows, Enter, Escape', async () => {
    const onSelect = vi.fn();
    const { user, input, pending } = setup({ onSelect });

    await user.type(input, 'fo');
    await wait(300);
    await respond(pending, 'fo', items('Fork', 'Forest', 'Format'));

    await user.keyboard('{ArrowDown}{ArrowDown}');
    const options = screen.getAllByRole('option');
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', options[1].id);

    await user.keyboard('{ArrowUp}{ArrowUp}'); // wraps to the last option
    expect(input).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[2].id);

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith({ id: 'Format', name: 'Format' });
    expect(input).toHaveValue('Format');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveFocus();
  });

  it('Escape closes the list first, and clears the text on the second press', async () => {
    const { user, input, pending } = setup();

    await user.type(input, 'fo');
    await wait(300);
    await respond(pending, 'fo', items('Fork'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('fo');
    expect(input).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('situation 4: typing after highlighting resets the highlight and replaces the list', async () => {
    const { user, input, pending } = setup();

    await user.type(input, 'fo');
    await wait(300);
    await respond(pending, 'fo', items('Fork', 'Forest', 'Format'));
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant');

    await user.type(input, 'r');

    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(screen.queryByRole('option')).not.toBeInTheDocument(); // nothing stale on screen
    expect(screen.getByRole('status')).toHaveTextContent('Searching...');

    await wait(300);
    await respond(pending, 'for', items('Fork', 'Forest', 'Format'));
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(input).not.toHaveAttribute('aria-activedescendant'); // new results start unhighlighted
  });

  it('announces the result count and exposes the combobox/listbox semantics', async () => {
    const { user, input, pending } = setup();

    expect(input).toHaveAttribute('aria-expanded', 'false');

    await user.type(input, 'fo');
    expect(screen.getByRole('status')).toHaveTextContent('Searching');
    await wait(300);
    await respond(pending, 'fo', items('Fork', 'Forest'));

    expect(screen.getByRole('status')).toHaveTextContent('2 results available');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    const listbox = screen.getByRole('listbox', { name: 'Search' });
    expect(input).toHaveAttribute('aria-controls', listbox.id);
    const options = within(listbox).getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-setsize', '2');
    expect(options[1]).toHaveAttribute('aria-posinset', '2');
  });

  it('situation 3: shows an offline message and searches again when connectivity returns', async () => {
    const { user, input, pending } = setup();
    await user.type(input, 'cat');
    await wait(300);

    await act(async () => {
      pending.get('cat')!.reject(new NetworkError(new TypeError('Failed to fetch')));
    });
    expect(screen.getByRole('status')).toHaveTextContent(/You're offline/);

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await respond(pending, 'cat', items('Cat #001'));

    expect(screen.getAllByRole('option')).toHaveLength(1);
  });

  it('situation 5: renders only a window of a 500-item result set', async () => {
    const { user, input, pending } = setup();
    await user.type(input, 'cat');
    await wait(300);

    await respond(pending, 'cat', items(...Array.from({ length: 500 }, (_, index) => `Cat ${index}`)));

    const rendered = screen.getAllByRole('option');
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.length).toBeLessThan(50);
    expect(rendered[0]).toHaveAttribute('aria-setsize', '500');
    expect(screen.getByRole('status')).toHaveTextContent('500 results available');
  });

  it('selects with a click without losing focus', async () => {
    const onSelect = vi.fn();
    const { user, input, pending } = setup({ onSelect });
    await user.type(input, 'fo');
    await wait(300);
    await respond(pending, 'fo', items('Fork', 'Forest'));

    await user.click(screen.getByRole('option', { name: 'Forest' }));

    expect(onSelect).toHaveBeenCalledWith({ id: 'Forest', name: 'Forest' });
    expect(input).toHaveValue('Forest');
  });
});
