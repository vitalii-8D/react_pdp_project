import { DEFAULT_CACHE_MAX_ENTRIES } from './constants';

export interface QueryCacheOptions {
  // Most entries kept; the least recently *used* one is evicted first.
  maxEntries?: number;
  // How long an entry stays fresh. Omit for "until evicted".
  ttlMs?: number;
  // Injectable clock so tests don't need real time.
  now?: () => number;
}

interface CacheEntry<T> {
  results: readonly T[];
  storedAt: number;
}

// A small LRU map of `normalized query -> results`. It keeps the whole history of what was
// searched (not just the latest response), which is what makes backspacing and retyping instant.
// JS `Map` iterates in insertion order, so "re-insert on read" is all an LRU needs.
export class QueryCache<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number | undefined;
  private readonly now: () => number;

  constructor({ maxEntries = DEFAULT_CACHE_MAX_ENTRIES, ttlMs, now = Date.now }: QueryCacheOptions = {}) {
    this.maxEntries = Math.max(1, maxEntries);
    this.ttlMs = ttlMs;
    this.now = now;
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: string): readonly T[] | undefined {
    const entry = this.entries.get(key);

    if (!entry) {
      return undefined;
    }

    if (this.ttlMs !== undefined && this.now() - entry.storedAt > this.ttlMs) {
      this.entries.delete(key);

      return undefined;
    }

    // Mark as most recently used.
    this.entries.delete(key);
    this.entries.set(key, entry);

    return entry.results;
  }

  set(key: string, results: readonly T[]): void {
    this.entries.delete(key);
    this.entries.set(key, { results, storedAt: this.now() });

    if (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;

      if (oldest !== undefined) {
        this.entries.delete(oldest);
      }
    }
  }

  clear(): void {
    this.entries.clear();
  }
}
