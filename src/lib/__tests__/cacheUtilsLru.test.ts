/**
 * N-265: o cache em memória tinha limite nenhum — o `Map` crescia enquanto a
 * aba ficasse aberta. Agora despeja a entrada menos usada (LRU) acima de
 * `MEMORY_CACHE_MAX_ENTRIES`.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  setCache,
  getCache,
  clearAllMemoryCache,
  MEMORY_CACHE_MAX_ENTRIES,
} from '../cacheUtils';

describe('cacheUtils — despejo LRU', () => {
  beforeEach(() => {
    clearAllMemoryCache();
  });

  it('a chave menos usada sai quando passa do limite', () => {
    for (let i = 0; i < MEMORY_CACHE_MAX_ENTRIES; i++) {
      setCache(`k${i}`, i, 60_000);
    }
    expect(getCache<number>('k0')).toBe(0);
    // `k0` acabou de ser lida: agora a mais antiga é `k1`.
    setCache('nova', 'x', 60_000);
    expect(getCache<number>('k1')).toBeNull();
    expect(getCache<number>('k0')).toBe(0);
    expect(getCache<string>('nova')).toBe('x');
  });

  it('cache nunca passa do teto', () => {
    for (let i = 0; i < MEMORY_CACHE_MAX_ENTRIES + 50; i++) {
      setCache(`chave-${i}`, i, 60_000);
    }
    let vivos = 0;
    for (let i = 0; i < MEMORY_CACHE_MAX_ENTRIES + 50; i++) {
      if (getCache<number>(`chave-${i}`) !== null) vivos++;
    }
    expect(vivos).toBe(MEMORY_CACHE_MAX_ENTRIES);
  });
});