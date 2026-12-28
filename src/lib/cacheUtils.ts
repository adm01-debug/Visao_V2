/**
 * Cache Utilities - VISÃO
 * Gerenciamento de cache em memória e localStorage com suporte a TTL (Time To Live).
 */
import { logger } from '@/lib/logger';

interface CacheItem<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cache em memória (Volátil) com despejo LRU.
 *
 * O Map guarda na ordem de uso: leitura e escrita re-inserem a chave no fim,
 * então `keys().next()` é sempre a entrada menos usada. Sem o limite o cache
 * crescia indefinidamente numa aba aberta o dia todo (heatmap e listas usam
 * chaves que incluem filtros e período).
 */
export const MEMORY_CACHE_MAX_ENTRIES = 200;

const memoryCache = new Map<string, CacheItem<unknown>>();

function evictLeastRecentlyUsed(): void {
  while (memoryCache.size > MEMORY_CACHE_MAX_ENTRIES) {
    const oldest = memoryCache.keys().next();
    if (oldest.done) return;
    memoryCache.delete(oldest.value);
  }
}

/** Move a chave para o fim da fila de uso (mais recente). */
function touch(key: string, item: CacheItem<unknown>): void {
  memoryCache.delete(key);
  memoryCache.set(key, item);
}

/**
 * Define um valor no cache
 */
export function setCache<T>(
  key: string,
  value: T,
  ttlMs: number = 300000,
  storage: 'memory' | 'local' = 'memory'
): void {
  const expiresAt = Date.now() + ttlMs;
  const item: CacheItem<T> = { value, expiresAt };

  if (storage === 'memory') {
    touch(key, item);
    evictLeastRecentlyUsed();
  } else {
    try {
      localStorage.setItem(key, JSON.stringify(item));
    } catch (e) {
      logger.warn('Erro ao salvar no localStorage', e, 'Cache');
    }
  }
}

/**
 * Obtém um valor do cache
 */
export function getCache<T>(key: string, storage: 'memory' | 'local' = 'memory'): T | null {
  let item: CacheItem<T> | undefined;

  if (storage === 'memory') {
    const hit = memoryCache.get(key) as CacheItem<T> | undefined;
    if (hit) touch(key, hit);
    item = hit;
  } else {
    try {
      const saved = localStorage.getItem(key);
      if (saved) item = JSON.parse(saved);
    } catch {
      return null;
    }
  }

  if (!item) return null;

  // Verifica expiração
  if (Date.now() > item.expiresAt) {
    if (storage === 'memory') {
      memoryCache.delete(key);
    } else {
      localStorage.removeItem(key);
    }
    return null;
  }

  return item.value;
}

/**
 * Limpa uma chave do cache
 */
export function clearCache(key: string): void {
  memoryCache.delete(key);
  localStorage.removeItem(key);
}

/**
 * Limpa todo o cache em memória
 */
export function clearAllMemoryCache(): void {
  memoryCache.clear();
}

export default {
  setCache,
  getCache,
  clearCache,
  clearAllMemoryCache,
};
