import { createHash } from 'node:crypto';
import type { SearchResponsePayload } from '../knowledge/schema.ts';

if ('window' in globalThis) {
  throw new Error('server/search/cache.ts must never be imported in browser code.');
}

interface CacheEntry {
  expiresAt: number;
  value: SearchResponsePayload;
}

const DEFAULT_MAX_ENTRIES = 128;
const DEFAULT_TTL_MS = 5 * 60 * 1000;

/**
 * Bounded in-memory LRU/TTL cache for repeated safe queries.
 * Keys are SHA-256 digests so no raw visitor PII or IP addresses are stored.
 */
export class SearchCache {
  private readonly map = new Map<string, CacheEntry>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxEntries = DEFAULT_MAX_ENTRIES, ttlMs = DEFAULT_TTL_MS) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  static makeKey(normalizedQuery: string, modeTag: string): string {
    return createHash('sha256')
      .update(`${modeTag}::${normalizedQuery.toLowerCase().trim()}`)
      .digest('hex');
  }

  get(key: string, now = Date.now()): SearchResponsePayload | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.map.delete(key);
      return null;
    }
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, entry);
    return { ...entry.value, cached: true };
  }

  set(key: string, value: SearchResponsePayload, now = Date.now()): void {
    if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, {
      expiresAt: now + this.ttlMs,
      value: { ...value, cached: false },
    });
  }

  clear(): void {
    this.map.clear();
  }
}
