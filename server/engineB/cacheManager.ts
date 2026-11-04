interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class EngineBCacheManager {
  private searchCache = new Map<string, CacheEntry<any>>();
  private metadataCache = new Map<string, CacheEntry<any>>();
  private hitCount = 0;
  private missCount = 0;

  private searchTtlMs = 10 * 60 * 1000; // 10 minutes
  private metadataTtlMs = 60 * 60 * 1000; // 60 minutes

  public getSearch<T>(key: string): T | null {
    const cleanKey = key.trim().toLowerCase();
    const entry = this.searchCache.get(cleanKey);
    if (!entry) {
      this.missCount++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.searchCache.delete(cleanKey);
      this.missCount++;
      return null;
    }

    this.hitCount++;
    return entry.data as T;
  }

  public setSearch<T>(key: string, data: T, customTtlMs?: number): void {
    const cleanKey = key.trim().toLowerCase();
    this.searchCache.set(cleanKey, {
      data,
      expiresAt: Date.now() + (customTtlMs || this.searchTtlMs),
    });
  }

  public getMetadata<T>(key: string): T | null {
    const entry = this.metadataCache.get(key);
    if (!entry) {
      this.missCount++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.metadataCache.delete(key);
      this.missCount++;
      return null;
    }

    this.hitCount++;
    return entry.data as T;
  }

  public setMetadata<T>(key: string, data: T, customTtlMs?: number): void {
    this.metadataCache.set(key, {
      data,
      expiresAt: Date.now() + (customTtlMs || this.metadataTtlMs),
    });
  }

  public clearSearchCache(): number {
    const count = this.searchCache.size;
    this.searchCache.clear();
    return count;
  }

  public clearAll(): { searchCleared: number; metadataCleared: number } {
    const searchCleared = this.searchCache.size;
    const metadataCleared = this.metadataCache.size;
    this.searchCache.clear();
    this.metadataCache.clear();
    return { searchCleared, metadataCleared };
  }

  public getStats() {
    return {
      searchEntries: this.searchCache.size,
      metadataEntries: this.metadataCache.size,
      hitCount: this.hitCount,
      missCount: this.missCount,
      hitRatio: this.hitCount + this.missCount > 0
        ? ((this.hitCount / (this.hitCount + this.missCount)) * 100).toFixed(1) + '%'
        : '0%',
    };
  }
}

export const engineBCache = new EngineBCacheManager();
