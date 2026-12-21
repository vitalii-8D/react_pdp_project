import { describe, expect, it } from 'vitest';

import { QueryCache } from './query-cache';

describe('QueryCache', () => {
  it('stores the history of queries, not just the latest', () => {
    const cache = new QueryCache<string>();
    cache.set('foo', ['a']);
    cache.set('fo', ['b']);

    expect(cache.get('foo')).toEqual(['a']);
    expect(cache.get('fo')).toEqual(['b']);
  });

  it('evicts the least recently used entry', () => {
    const cache = new QueryCache<string>({ maxEntries: 2 });
    cache.set('a', ['1']);
    cache.set('b', ['2']);
    cache.get('a'); // a is now more recent than b
    cache.set('c', ['3']);

    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toEqual(['1']);
    expect(cache.get('c')).toEqual(['3']);
  });

  it('expires entries after the ttl', () => {
    let now = 0;
    const cache = new QueryCache<string>({ ttlMs: 1000, now: () => now });
    cache.set('a', ['1']);

    now = 999;
    expect(cache.get('a')).toEqual(['1']);

    now = 2000;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });
});
