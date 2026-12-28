/**
 * E116 (correção): arquivar não pode manter a pessoa ou o veículo reconhecido.
 *
 * A tarefa 210 trocou "excluir" por "arquivar" (`is_active: false`). Sem o
 * filtro, o cadastro arquivado continuava sendo reconhecido — e até autorizado.
 * Estes testes percorrem as leituras reais e exigem:
 *  - reconhecer, autorizar, alertar e listar só veem cadastro ativo;
 *  - a cópia no aparelho (queda de conexão) perde o arquivado;
 *  - o histórico (quem passou, quando) continua mostrando o nome do arquivado.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, render, screen, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

// ---------------------------------------------------------------------------
// Banco falso: guarda as linhas e honra `.eq('is_active', true)` como o Supabase.
// ---------------------------------------------------------------------------
interface Linha {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [campo: string]: any;
}

type Filtro = { coluna: string; valor: unknown };

let banco: Record<string, Linha[]> = {};
const consultas: Array<{ tabela: string; filtros: Filtro[]; colunas: string }> = [];

function tabela(nome: string): Linha[] {
  banco[nome] ??= [];
  return banco[nome];
}

function filtra(linhas: Linha[], filtros: Filtro[]): Linha[] {
  // Filtro por relação (`registered_persons.is_active`) é honrado pelo cadastro,
  // que os próprios testes já limitam à pessoa ativa.
  return linhas.filter((l) =>
    filtros.every((f) =>
      f.coluna.endsWith('.is_active') ? true : (l[f.coluna] ?? true) === f.valor
    )
  );
}

class AtualizacaoFalsa implements PromiseLike<{ error: null }> {
  constructor(
    readonly nome: string,
    readonly linha: Linha,
    readonly filtros: Filtro[] = []
  ) {}
  eq(coluna: string, valor: unknown) {
    return new AtualizacaoFalsa(this.nome, this.linha, [...this.filtros, { coluna, valor }]);
  }
  then<T1 = { error: null }, T2 = never>(
    ok?: ((v: { error: null }) => T1 | PromiseLike<T1>) | null,
    falha?: ((e: unknown) => T2 | PromiseLike<T2>) | null
  ): PromiseLike<T1 | T2> {
    consultas.push({ tabela: this.nome, filtros: this.filtros, colunas: 'update' });
    for (const l of filtra(tabela(this.nome), this.filtros)) Object.assign(l, this.linha);
    return Promise.resolve({ error: null }).then(ok, falha);
  }
}

class ConsultaFalsa implements PromiseLike<{ data: unknown; error: null; count: number }> {
  constructor(
    readonly nome: string,
    readonly colunas = '*',
    readonly head = false,
    readonly filtros: Filtro[] = []
  ) {}
  select(colunas = '*', opcoes?: { head?: boolean }) {
    return new ConsultaFalsa(this.nome, colunas, opcoes?.head ?? false, this.filtros);
  }
  eq(coluna: string, valor: unknown) {
    return new ConsultaFalsa(this.nome, this.colunas, this.head, [
      ...this.filtros,
      { coluna, valor },
    ]);
  }
  neq() {
    return this;
  }
  not() {
    return this;
  }
  in() {
    return this;
  }
  is() {
    return this;
  }
  gte() {
    return this;
  }
  lte() {
    return this;
  }
  lt() {
    return this;
  }
  order() {
    return this;
  }
  limit() {
    return this;
  }
  range() {
    return this;
  }
  update(linha: Linha) {
    return new AtualizacaoFalsa(this.nome, linha, this.filtros);
  }
  delete() {
    throw new Error(`delete não é permitido em ${this.nome} (E116)`);
  }
  maybeSingle() {
    const linhas = filtra(tabela(this.nome), this.filtros);
    return Promise.resolve({ data: linhas[0] ?? null, error: null });
  }
  single() {
    return this.maybeSingle();
  }
  then<T1 = { data: unknown; error: null; count: number }, T2 = never>(
    ok?: ((v: { data: unknown; error: null; count: number }) => T1 | PromiseLike<T1>) | null,
    falha?: ((e: unknown) => T2 | PromiseLike<T2>) | null
  ): PromiseLike<T1 | T2> {
    consultas.push({ tabela: this.nome, filtros: this.filtros, colunas: this.colunas });
    const linhas = filtra(tabela(this.nome), this.filtros);
    const dados = this.head ? null : linhas.map((l) => ({ ...l }));
    return Promise.resolve({ data: dados, error: null, count: linhas.length }).then(ok, falha);
  }
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (nome: string) => new ConsultaFalsa(nome),
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1' } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }) }),
    removeChannel: async () => {},
    rpc: async () => ({ data: [], error: null }),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, role: 'admin' }),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));
vi.mock('@/hooks/useManagedFilters', () => ({
  useManagedFilters: () => ({
    filters: { search: '', activeOnly: true },
    setFilters: vi.fn(),
  }),
}));
const cachePersons = vi.fn(async (_p: unknown[]) => {});
const cacheVazio = vi.fn(async () => {});
vi.mock('@/lib/offlineStorage', () => ({
  initOfflineDB: async () => ({}),
  cachePersons: (p: unknown[]) => cachePersons(p),
  getCachedPersons: async () => [],
  cacheCameras: () => cacheVazio(),
  cacheZones: () => cacheVazio(),
  cacheAlerts: () => cacheVazio(),
  getPendingActions: async () => [],
  removePendingAction: async () => {},
  addPendingAction: async () => 'a1',
  getStorageStats: async () => ({
    pendingActionsCount: 0,
    cachedAlertsCount: 0,
    cachedCamerasCount: 0,
    cachedPersonsCount: 0,
  }),
}));

function envolver(children: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const pessoaAtiva = { id: 'p-ativa', name: 'Ana Ativa', list_type: 'whitelist', is_active: true };
const pessoaArquivada = {
  id: 'p-arquivada',
  name: 'Bia Arquivada',
  list_type: 'blacklist',
  is_active: false,
};

beforeEach(() => {
  banco = {};
  consultas.length = 0;
  cachePersons.mockClear();
});

describe('placa arquivada é lida como desconhecida', () => {
  function placa(plate: string, list_type: string, is_active: boolean) {
    return {
      id: `r-${plate}`,
      plate,
      list_type,
      is_active,
      owner_name: 'Fulano',
      vehicle_type: 'car',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
  }

  async function montar() {
    const { usePlateDetections } = await import('@/hooks/usePlateDetections');
    const r = renderHook(() => usePlateDetections());
    await waitFor(() => expect(r.result.current.loading).toBe(false));
    return r;
  }

  it('não autoriza nem bloqueia e sai da lista carregada', async () => {
    banco.registered_plates = [
      placa('ABC1D23', 'whitelist', false),
      placa('XYZ9K88', 'blacklist', false),
      placa('BBB2C34', 'whitelist', true),
    ];
    const { result } = await montar();

    const leitura = consultas.filter((c) => c.tabela === 'registered_plates');
    expect(leitura.length).toBeGreaterThan(0);
    for (const consulta of leitura) {
      expect(consulta.filtros).toContainEqual({ coluna: 'is_active', valor: true });
    }
    expect(result.current.checkPlateStatus('ABC1D23')).toBe('unknown');
    expect(result.current.checkPlateStatus('XYZ9K88')).toBe('unknown');
    expect(result.current.checkPlateStatus('BBB2C34')).toBe('authorized');
    expect(result.current.registeredPlates.map((p) => p.plate)).toEqual(['BBB2C34']);
  });
});

describe('rosto arquivado não casa', () => {
  const embeddings = [
    { id: 'e1', person_id: 'p-ativa', embedding: [1, 0], model_version: 'arcface_r100_v1' },
    { id: 'e2', person_id: 'p-arquivada', embedding: [0, 1], model_version: 'arcface_r100_v1' },
  ];

  it('galeria do InsightFace pede só cadastro ativo', async () => {
    banco.face_embeddings = embeddings;
    banco.registered_persons = [pessoaAtiva, pessoaArquivada];
    const { useInsightFace } = await import('@/lib/insightface/useInsightFace');
    const r = renderHook(() => useInsightFace(), { wrapper: ({ children }) => envolver(children) });
    await waitFor(() => expect(r.result.current.embeddings.isSuccess).toBe(true));

    expect(r.result.current.embeddings.data).toBeDefined();
    const consulta = consultas.find((c) => c.tabela === 'face_embeddings');
    expect(consulta?.filtros).toContainEqual({
      coluna: 'registered_persons.is_active',
      valor: true,
    });
  });

  it('galeria da comparação por referência pede só cadastro ativo', async () => {
    banco.face_embeddings = embeddings;
    banco.registered_persons = [pessoaAtiva, pessoaArquivada];
    const { useReferenceFaceMatch } = await import('@/hooks/useReferenceFaceMatch');
    const r = renderHook(() => useReferenceFaceMatch(), {
      wrapper: ({ children }) => envolver(children),
    });
    await waitFor(() => expect(consultas.some((c) => c.tabela === 'face_embeddings')).toBe(true));
    const consulta = consultas.find((c) => c.tabela === 'face_embeddings');
    expect(consulta?.filtros).toContainEqual({
      coluna: 'registered_persons.is_active',
      valor: true,
    });
  });

  it('lista de bloqueio do alerta em tempo real ignora a arquivada', async () => {
    banco.registered_persons = [pessoaAtiva, pessoaArquivada];
    const { useFaceRecognitionAlerts } = await import('@/hooks/useFaceRecognitionAlerts');
    const r = renderHook(
      () => useFaceRecognitionAlerts({ cameraId: 'cam-1', cameraName: 'Portaria' }),
      { wrapper: ({ children }) => envolver(children) }
    );
    await act(async () => {
      await r.result.current.addToBlacklist('p-ativa', 'teste');
    });
    // A carga da lista (addToBlacklist) já devolve só cadastro ativo: a
    // arquivada não volta para a lista de alerta.
    await waitFor(() =>
      expect(consultas.some((c) => c.tabela === 'registered_persons')).toBe(true)
    );
    const consultaBlacklist = consultas.find((c) =>
      c.filtros.some((f) => f.coluna === 'list_type' && f.valor === 'blacklist')
    );
    expect(consultaBlacklist?.filtros).toContainEqual({ coluna: 'is_active', valor: true });
    expect(r.result.current.blacklist.map((p) => p.id)).not.toContain('p-arquivada');
  });

  it('sem internet, a cópia no aparelho perde o arquivado', async () => {
    banco.registered_persons = [pessoaAtiva, pessoaArquivada];
    const { useOfflineSync } = await import('@/hooks/useOfflineSync');
    const r = renderHook(() => useOfflineSync(), { wrapper: ({ children }) => envolver(children) });
    await act(async () => {
      await r.result.current.syncNow();
    });
    await waitFor(() =>
      expect(consultas.some((c) => c.tabela === 'registered_persons')).toBe(true)
    );
    for (const consulta of consultas.filter((c) => c.tabela === 'registered_persons')) {
      expect(consulta.filtros).toContainEqual({ coluna: 'is_active', valor: true });
    }
    expect(cachePersons).toHaveBeenCalled();
    const guardadas = cachePersons.mock.calls.flatMap(([p]) => p as Linha[]);
    expect(guardadas.map((p) => p.id)).toEqual(['p-ativa']);
  });
});

describe('lista de segurança não mostra o arquivado', () => {
  // A página traz o layout inteiro; a montagem é pesada nesta máquina.
  it('SecurityPage só carrega quem está ativo', { timeout: 90_000 }, async () => {
    banco.registered_persons = [
      { ...pessoaAtiva, created_at: '2026-01-01T00:00:00Z', notes: null },
      { ...pessoaArquivada, created_at: '2026-01-01T00:00:00Z', notes: null },
    ];
    const { SecurityPage } = await import('@/pages/SecurityPage');
    const { MemoryRouter } = await import('react-router-dom');
    render(
      <MemoryRouter>
        <SecurityPage />
      </MemoryRouter>,
      { wrapper: ({ children }) => envolver(children) }
    );
    await waitFor(() =>
      expect(consultas.some((c) => c.tabela === 'registered_persons')).toBe(true)
    );
    const consulta = consultas.find((c) => c.tabela === 'registered_persons');
    expect(consulta?.filtros).toContainEqual({ coluna: 'is_active', valor: true });
    const lidas = filtra(banco.registered_persons, consulta?.filtros ?? []);
    expect(lidas.map((p) => p.id)).toEqual(['p-ativa']);
    expect(screen.queryByText('Bia Arquivada')).toBeNull();
  });
});

describe('histórico antigo continua com o nome do arquivado', () => {
  it('a lista de pessoas para consulta/histórico traz a arquivada', async () => {
    banco.registered_persons = [pessoaAtiva, pessoaArquivada];
    const { usePeopleData } = await import('@/components/people/usePeopleData');
    const r = renderHook(() => usePeopleData());
    await waitFor(() => expect(r.result.current.loading).toBe(false));
    expect(r.result.current.people.map((p) => p.id)).toEqual(
      expect.arrayContaining(['p-ativa', 'p-arquivada'])
    );
  });

  it('o cadastro arquivado pode ser reativado sem perder o histórico', async () => {
    banco.registered_persons = [pessoaAtiva, { ...pessoaArquivada }];
    const { usePeopleData } = await import('@/components/people/usePeopleData');
    const r = renderHook(() => usePeopleData());
    await waitFor(() => expect(r.result.current.loading).toBe(false));

    await act(async () => {
      await r.result.current.handleRestorePerson(
        r.result.current.people.find((p) => p.id === 'p-arquivada')!
      );
    });

    expect(tabela('registered_persons').find((p) => p.id === 'p-arquivada')?.is_active).toBe(true);
  });
});
