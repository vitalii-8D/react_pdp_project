import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AutocompleteStatus } from '../../enums/autocomplete-status.enum';
import { NetworkError } from '../fetch-json';
import { createAutocompleteController } from './controller';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

// Every request is a deferred promise the test settles by hand, in any order.
function setup(options: { isOnline?: () => boolean } = {}) {
  const requests = new Map<string, Deferred<string[]>>();
  const signals = new Map<string, AbortSignal>();
  const fetchResults = vi.fn((query: string, signal: AbortSignal) => {
    const request = deferred<string[]>();
    requests.set(query, request);
    signals.set(query, signal);

    return request.promise;
  });
  const controller = createAutocompleteController<string>({
    fetchResults,
    debounceMs: 300,
    minLength: 2,
    isOnline: options.isOnline,
  });

  return { controller, fetchResults, requests, signals };
}

const flush = () => vi.advanceTimersByTimeAsync(0);

describe('createAutocompleteController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('situation 1: a late response for a superseded query never overwrites the current results', async () => {
    const { controller, fetchResults, requests, signals } = setup();

    controller.setQuery('fac');
    await vi.advanceTimersByTimeAsync(300);
    expect(fetchResults).toHaveBeenCalledTimes(1);

    // The user keeps typing while "fac" is still in flight.
    controller.setQuery('facebook');
    expect(signals.get('fac')?.aborted).toBe(true);
    // Nothing from "fac" is shown for the text "facebook".
    expect(controller.getSnapshot()).toMatchObject({
      query: 'facebook',
      results: [],
      status: AutocompleteStatus.Loading,
    });

    await vi.advanceTimersByTimeAsync(300);
    requests.get('facebook')!.resolve(['Facebook']);
    await flush();
    expect(controller.getSnapshot()).toMatchObject({ results: ['Facebook'], status: AutocompleteStatus.Success });

    // The server answers "fac" AFTER "facebook" (even though the request was aborted).
    requests.get('fac')!.resolve(['Face ID', 'Factorio']);
    await flush();
    expect(controller.getSnapshot()).toMatchObject({
      query: 'facebook',
      results: ['Facebook'],
      status: AutocompleteStatus.Success,
    });
  });

  it('situation 1b: a rejected late response is ignored too', async () => {
    const { controller, requests } = setup();

    controller.setQuery('fac');
    await vi.advanceTimersByTimeAsync(300);
    controller.setQuery('face');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('face')!.resolve(['Face ID']);
    await flush();

    requests.get('fac')!.reject(new Error('boom'));
    await flush();

    expect(controller.getSnapshot()).toMatchObject({ results: ['Face ID'], status: AutocompleteStatus.Success });
  });

  it('situation 2: backspacing to a searched query is a synchronous cache hit with no request', async () => {
    const { controller, fetchResults, requests } = setup();

    controller.setQuery('fo');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('fo')!.resolve(['Foo Fighters', 'Fork']);
    await flush();

    controller.setQuery('foo');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('foo')!.resolve(['Foo Fighters']);
    await flush();
    expect(fetchResults).toHaveBeenCalledTimes(2);

    controller.setQuery('fo'); // backspace

    // Visible in the very same tick: no timers advanced, no promises awaited.
    expect(controller.getSnapshot()).toMatchObject({
      query: 'fo',
      results: ['Foo Fighters', 'Fork'],
      status: AutocompleteStatus.Success,
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetchResults).toHaveBeenCalledTimes(2);
  });

  it('keeps state.query equal to the input when only casing or spacing changes', async () => {
    const { controller, fetchResults } = setup();

    controller.setQuery('Foo');
    await vi.advanceTimersByTimeAsync(300);
    controller.setQuery('foo ');

    expect(controller.getSnapshot().query).toBe('foo');
    expect(fetchResults).toHaveBeenCalledTimes(1);
  });

  it('keeps a response that arrived after the user moved on, so going back is instant', async () => {
    const { controller, fetchResults, requests } = setup();

    controller.setQuery('fac');
    await vi.advanceTimersByTimeAsync(300);
    controller.setQuery('face');
    requests.get('fac')!.resolve(['Face ID']); // arrives late
    await flush();

    controller.setQuery('fac');

    expect(controller.getSnapshot()).toMatchObject({ results: ['Face ID'], status: AutocompleteStatus.Success });
    expect(fetchResults).toHaveBeenCalledTimes(1);
  });

  it('sends one request per pause, however many keystrokes came before', async () => {
    const { controller, fetchResults } = setup();

    for (const text of ['fa', 'fac', 'face', 'faceb', 'facebo']) {
      controller.setQuery(text);
      await vi.advanceTimersByTimeAsync(100); // faster than the 300ms debounce
    }

    expect(fetchResults).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);

    expect(fetchResults).toHaveBeenCalledTimes(1);
    expect(fetchResults).toHaveBeenCalledWith('facebo', expect.any(AbortSignal));
  });

  it('does not search below the minimum length', async () => {
    const { controller, fetchResults } = setup();

    controller.setQuery('f');
    await vi.advanceTimersByTimeAsync(1000);

    expect(fetchResults).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({ status: AutocompleteStatus.Idle, results: [] });
  });

  it('treats case and surrounding whitespace as the same query', async () => {
    const { controller, fetchResults, requests } = setup();

    controller.setQuery('Foo');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('foo')!.resolve(['x']);
    await flush();
    controller.setQuery(' fOO ');

    expect(controller.getSnapshot()).toMatchObject({ results: ['x'], status: AutocompleteStatus.Success });
    expect(fetchResults).toHaveBeenCalledTimes(1);
  });

  it('situation 3: offline shows an offline state without a request, and retries when asked', async () => {
    let online = false;
    const { controller, fetchResults, requests } = setup({ isOnline: () => online });

    controller.setQuery('cat');
    await vi.advanceTimersByTimeAsync(1000);

    expect(fetchResults).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({ status: AutocompleteStatus.Offline, results: [] });

    online = true; // `online` event -> hook calls retry()
    controller.retry();
    expect(controller.getSnapshot().status).toBe(AutocompleteStatus.Loading);
    requests.get('cat')!.resolve(['Cat #001']);
    await flush();

    expect(controller.getSnapshot()).toMatchObject({ status: AutocompleteStatus.Success, results: ['Cat #001'] });
  });

  it('situation 3b: a network failure (NetworkError) becomes offline, and is not cached', async () => {
    const { controller, fetchResults, requests } = setup();

    controller.setQuery('cat');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('cat')!.reject(new NetworkError(new TypeError('Failed to fetch')));
    await flush();
    expect(controller.getSnapshot().status).toBe(AutocompleteStatus.Offline);

    controller.retry();
    requests.get('cat')!.resolve(['Cat #001']);
    await flush();

    expect(fetchResults).toHaveBeenCalledTimes(2);
    expect(controller.getSnapshot()).toMatchObject({ status: AutocompleteStatus.Success, results: ['Cat #001'] });
  });

  it('reports server errors with their message', async () => {
    const { controller, requests } = setup();

    controller.setQuery('cat');
    await vi.advanceTimersByTimeAsync(300);
    requests.get('cat')!.reject(new Error('Server exploded'));
    await flush();

    expect(controller.getSnapshot()).toMatchObject({ status: AutocompleteStatus.Error, error: 'Server exploded' });
  });

  it('ignores a retry when there is nothing to retry', () => {
    const { controller, fetchResults } = setup();

    controller.retry();

    expect(fetchResults).not.toHaveBeenCalled();
  });
});
