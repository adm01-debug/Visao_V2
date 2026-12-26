import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const linhasNotif: Array<Record<string, unknown>> = [];
const linhasFace: Array<Record<string, unknown>> = [];
let erroForcado: { message: string } | null = null;

function tabela(dados: Array<Record<string, unknown>>) {
  const filtros: Array<(r: Record<string, unknown>) => boolean> = [];
  let asc = true;
  const api = {
    select: () => api,
    eq: (col: string, val: unknown) => {
      filtros.push((r) => r[col] === val);
      return api;
    },
    is: (col: string, val: unknown) => {
      filtros.push((r) => (r[col] ?? null) === val);
      return api;
    },
    not: (col: string, op: string, val: unknown) => {
      // So o caso usado pela E012: `.not('name', 'eq', 'Telegram')`.
      filtros.push((r) => (op === 'eq' ? r[col] !== val : true));
      return api;
    },
    order: (_col: string, opts?: { ascending?: boolean }) => {
      asc = opts?.ascending !== false;
      return api;
    },
    limit: () => api,
    maybeSingle: async () => {
      const achadas = dados.filter((r) => filtros.every((f) => f(r)));
      achadas.sort((a, b) => Number(a.updated_at ?? 0) - Number(b.updated_at ?? 0));
      if (!asc) achadas.reverse();
      return { data: achadas[0] ?? null, error: null };
    },
    upsert: async (valor: Record<string, unknown>) => {
      if (erroForcado) return { error: erroForcado };
      const existente = valor.id
        ? dados.find((r) => r.id === valor.id)
        : valoresRepetidos(dados, valor);
      if (existente) Object.assign(existente, valor);
      else dados.push({ ...valor, id: `id-${dados.length + 1}`, updated_at: dados.length + 1 });
      return { error: null };
    },
  };
  return api;
}

function valoresRepetidos(dados: Array<Record<string, unknown>>, valor: Record<string, unknown>) {
  return dados.find(
    (r) => r.user_id === valor.user_id && (r.camera_id ?? null) === (valor.camera_id ?? null)
  );
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: (nome: string) =>
      nome === 'notification_configs' ? tabela(linhasNotif) : tabela(linhasFace),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { useSettingsData } from '../useSettingsData';
import { toast } from 'sonner';

async function carregar() {
  const { result } = renderHook(() => useSettingsData());
  await waitFor(() => expect(result.current.loading).toBe(false));
  return result;
}

describe('useSettingsData - salvar configuracao', () => {
  beforeEach(() => {
    linhasNotif.length = 0;
    linhasFace.length = 0;
    erroForcado = null;
    vi.clearAllMocks();
  });

  it('salvar duas vezes atualiza a mesma linha em vez de duplicar', async () => {
    const result = await carregar();
    await act(async () => {
      await result.current.saveSettings();
    });
    linhasNotif[0].name = 'alterado';
    await act(async () => {
      await result.current.saveSettings();
    });
    expect(linhasNotif).toHaveLength(1);
    expect(linhasNotif[0].id).toBe('id-1');
    expect(linhasFace).toHaveLength(1);
  });

  it('atualiza a linha mais recente quando ja existem duplicatas', async () => {
    linhasNotif.push(
      { id: 'antiga', user_id: 'u1', updated_at: 1 },
      { id: 'recente', user_id: 'u1', updated_at: 9 }
    );
    const result = await carregar();
    await act(async () => {
      await result.current.saveSettings();
    });
    expect(linhasNotif).toHaveLength(2);
    expect(linhasNotif.find((r) => r.id === 'recente')?.enabled).toBeDefined();
  });

  it('erro do banco vira toast de erro, nunca de sucesso', async () => {
    const result = await carregar();
    erroForcado = { message: 'sem permissao' };
    await act(async () => {
      await result.current.saveSettings();
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });
});
