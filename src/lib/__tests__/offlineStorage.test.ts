/**
 * Stub mínimo de IndexedDB em memória — o projeto não depende de fake-indexeddb
 * e o offlineStorage só usa as operações abaixo.
 */
type Handler = ((ev: unknown) => void) | null;

class Req<T = unknown> {
  result: T = undefined as unknown as T;
  error: Error | null = null;
  onsuccess: Handler = null;
  onerror: Handler = null;
}

class Store {
  constructor(public data = new Map<string, Record<string, unknown>>()) {}
}

class Tx {
  oncomplete: Handler = null;
  onerror: Handler | null = null;
  error: Error | null = null;
  private operacoes: Array<() => void> = [];

  constructor(
    private stores: Map<string, Store>,
    names: string[]
  ) {
    for (const n of names) if (!stores.has(n)) throw new Error(`store inexistente: ${n}`);
    queueMicrotask(() => this.flush());
  }

  private flush() {
    for (const op of this.operacoes) op();
    this.oncomplete?.(null);
  }

  agendar(op: () => void) {
    this.operacoes.push(op);
  }

  objectStore(name: string) {
    const store = this.stores.get(name);
    if (!store) throw new Error(`store inexistente: ${name}`);
    return new StoreOps(store, this);
  }
}

class StoreOps {
  constructor(
    private store: Store,
    private tx: Tx
  ) {}

  private rodar<T>(fn: () => T): Req<T> {
    const req = new Req<T>();
    this.tx.agendar(() => {
      try {
        req.result = fn();
        req.onsuccess?.(null);
      } catch (e) {
        req.error = e as Error;
        req.onerror?.(null);
      }
    });
    return req;
  }

  chave(v: Record<string, unknown>) {
    return String(v.key ?? v.id);
  }

  put(value: Record<string, unknown>) {
    return this.rodar(() => {
      this.store.data.set(this.chave(value), { ...value });
      return this.chave(value);
    });
  }

  add(value: Record<string, unknown>) {
    return this.rodar(() => {
      this.store.data.set(this.chave(value), { ...value });
      return this.chave(value);
    });
  }

  get(key: string) {
    return this.rodar(() => {
      const v = this.store.data.get(key);
      return v ? { ...v } : undefined;
    });
  }

  getAll() {
    return this.rodar(() => [...this.store.data.values()].map((v) => ({ ...v })));
  }

  delete(key: string) {
    return this.rodar(() => this.store.data.delete(key));
  }

  clear() {
    return this.rodar(() => this.store.data.clear());
  }

  count() {
    return this.rodar(() => this.store.data.size);
  }
}

const STORES = ['dataCache', 'pendingActions', 'alerts', 'cameras', 'persons'];

function instalarIDB() {
  const stores = new Map<string, Store>(STORES.map((n) => [n, new Store()]));
  const database = {
    objectStoreNames: { contains: (n: string) => STORES.includes(n) },
    transaction(names: string | string[]) {
      return new Tx(stores, Array.isArray(names) ? names : [names]);
    },
  };

  vi.stubGlobal('indexedDB', {
    open: () => {
      const request = new Req<typeof database>();
      request.result = database;
      queueMicrotask(() => {
        request.onsuccess?.(null);
      });
      return request;
    },
  });

  return stores;
}

async function importar() {
  vi.resetModules();
  return await import('../offlineStorage');
}

let stores: Map<string, Store>;

beforeEach(() => {
  stores = instalarIDB();
  // uuid determinístico e sequencial
  let n = 0;
  vi.stubGlobal('crypto', { randomUUID: () => `uuid-${++n}` });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('offlineStorage', () => {
  it('cacheia e lê dados de volta', async () => {
    const lib = await importar();
    await lib.cacheData('cameras', [{ id: 1 }]);
    expect(await lib.getCachedData('cameras')).toEqual([{ id: 1 }]);
  });

  it('devolve null para chave inexistente', async () => {
    const lib = await importar();
    expect(await lib.getCachedData('inexistente')).toBeNull();
  });

  it('expira o cache pelo TTL e apaga a entrada', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
    const lib = await importar();
    await lib.cacheData('eventos', { a: 1 }, 1);
    vi.setSystemTime(new Date('2026-12-06T10:02:00Z'));
    expect(await lib.getCachedData('eventos')).toBeNull();
    vi.useRealTimers();
    expect(stores.get('dataCache')!.data.size).toBe(0);
  });

  it('enfileira ação pendente com retries zerados e id único', async () => {
    const lib = await importar();
    const id = await lib.addPendingAction({
      type: 'update',
      table: 'alerts',
      data: { is_read: true },
    });
    expect(id).toBe('uuid-1');
    const acoes = await lib.getPendingActions();
    expect(acoes).toHaveLength(1);
    expect(acoes[0]).toMatchObject({ id, type: 'update', table: 'alerts', retries: 0 });
    expect(acoes[0].timestamp).toBeGreaterThan(0);
  });

  it('incrementa retries e remove a ação pendente', async () => {
    const lib = await importar();
    const id = await lib.addPendingAction({ type: 'create', table: 'persons', data: {} });
    await lib.updatePendingActionRetries(id);
    await lib.updatePendingActionRetries(id);
    expect((await lib.getPendingActions())[0].retries).toBe(2);
    await lib.removePendingAction(id);
    expect(await lib.getPendingActions()).toHaveLength(0);
  });

  it('devolve as quatro contagens em getStorageStats', async () => {
    const lib = await importar();
    await lib.addPendingAction({ type: 'create', table: 'x', data: {} });
    await lib.cacheAlerts([{ id: 'a' }, { id: 'b' }]);
    await lib.cacheCameras([{ id: 'c' }]);
    expect(await lib.getStorageStats()).toEqual({
      pendingActionsCount: 1,
      cachedAlertsCount: 2,
      cachedCamerasCount: 1,
      cachedPersonsCount: 0,
    });
  });

  it('limpa todos os stores de uma vez', async () => {
    const lib = await importar();
    await lib.cacheData('k', 'v');
    await lib.addPendingAction({ type: 'create', table: 'x', data: {} });
    await lib.cacheAlerts([{ id: 'a' }]);
    await lib.clearAllOfflineData();
    for (const nome of STORES) expect(stores.get(nome)!.data.size).toBe(0);
  });
});
