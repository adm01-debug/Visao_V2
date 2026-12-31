import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const platesRef: { current: unknown[] } = { current: [] };

function makeQuery(rows: unknown[]) {
  const q: Record<string, unknown> = {};
  const chain = () => q;
  q.select = chain;
  q.order = chain;
  q.limit = chain;
  q.eq = chain;
  q.delete = vi.fn(async () => ({ error: null }));
  q.single = vi.fn(async () => ({ data: insertedRow, error: null }));
  const resolved = Promise.resolve({ data: rows, error: null });
  q.then = (res: (v: unknown) => unknown) => resolved.then(res);
  return q;
}

const invoke = vi.fn(async () => ({
  data: { results: { telegram: { success: true } } },
  error: null,
}));
const alertsInsert = vi.fn(async () => ({ error: null }));
let insertedRow: Record<string, unknown> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...(a as [])) },
    from: (table: string) => {
      if (table === 'registered_plates') return makeQuery(platesRef.current);
      if (table === 'alerts') return { insert: alertsInsert };
      const q = makeQuery([]);
      q.insert = vi.fn((payload: Record<string, unknown>) => {
        insertedRow = {
          id: 'det-1',
          timestamp: '2026-01-02T00:00:00Z',
          created_at: '2026-01-02T00:00:00Z',
          ...payload,
        };
        return { select: () => q };
      });
      return q;
    },
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
}));

const playSound = vi.fn();
vi.mock('@/lib/alertSounds', () => ({ playCriticalAlertSound: () => playSound() }));

import { usePlateDetections } from '../usePlateDetections';

function regPlate(plate: string, list_type: string, is_active = true) {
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

async function mount() {
  const r = renderHook(() => usePlateDetections());
  await waitFor(() => expect(r.result.current.loading).toBe(false));
  return r;
}

describe('usePlateDetections', () => {
  beforeEach(() => {
    platesRef.current = [];
    alertsInsert.mockClear();
    toastError.mockClear();
    playSound.mockClear();
  });

  it('placa nao cadastrada resulta em unknown', async () => {
    const { result } = await mount();
    expect(result.current.checkPlateStatus('ABC1D23')).toBe('unknown');
  });

  it('placa na whitelist resulta em authorized', async () => {
    platesRef.current = [regPlate('ABC1D23', 'whitelist')];
    const { result } = await mount();
    expect(result.current.checkPlateStatus('ABC1D23')).toBe('authorized');
  });

  it('placa na blacklist resulta em blacklist', async () => {
    platesRef.current = [regPlate('XYZ9K88', 'blacklist')];
    const { result } = await mount();
    expect(result.current.checkPlateStatus('XYZ9K88')).toBe('blacklist');
  });

  it('normaliza hifen, espaco e minusculas antes de comparar', async () => {
    platesRef.current = [regPlate('ABC-1D23', 'whitelist')];
    const { result } = await mount();
    expect(result.current.checkPlateStatus('abc 1d23')).toBe('authorized');
  });

  it('placa inativa nao e considerada', async () => {
    platesRef.current = [regPlate('ABC1D23', 'blacklist', false)];
    const { result } = await mount();
    expect(result.current.checkPlateStatus('ABC1D23')).toBe('unknown');
  });

  it('visitor nao vira autorizado', async () => {
    platesRef.current = [regPlate('VIS1234', 'visitor')];
    const { result } = await mount();
    expect(result.current.checkPlateStatus('VIS1234')).toBe('unknown');
  });

  it('carrega placas cadastradas do banco', async () => {
    platesRef.current = [regPlate('ABC1D23', 'whitelist'), regPlate('XYZ9K88', 'blacklist')];
    const { result } = await mount();
    expect(result.current.registeredPlates).toHaveLength(2);
  });

  it('veiculo na blacklist dispara som, toast e alerta critico', async () => {
    platesRef.current = [regPlate('XYZ9K88', 'blacklist')];
    const { result } = await mount();

    act(() => {
      void result.current.addDetection({
        plate: 'xyz9k88',
        confidence: 0.95,
        camera_id: 'cam-1',
        camera_name: 'Portaria',
        vehicle_type: 'car',
      } as never);
    });

    await waitFor(() => expect(alertsInsert).toHaveBeenCalled());
    expect(playSound).toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('blacklist'),
      expect.objectContaining({ duration: 15000 })
    );
    expect(alertsInsert).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'critical', type: 'security', camera_id: 'cam-1' })
    );
    // Sem isto o modo de teste não segura o Telegram.
    expect(invoke).toHaveBeenCalledWith('send-alert-notification', {
      body: expect.objectContaining({ testContext: { userId: 'user-1', cameraId: 'cam-1' } }),
    });
  });

  it('veiculo autorizado nao dispara alerta', async () => {
    platesRef.current = [regPlate('ABC1D23', 'whitelist')];
    const { result } = await mount();

    act(() => {
      void result.current.addDetection({
        plate: 'ABC1D23',
        confidence: 0.9,
        camera_id: 'cam-1',
        camera_name: 'Portaria',
        vehicle_type: 'car',
      } as never);
    });

    await waitFor(() => expect(toastError).not.toHaveBeenCalled());
    expect(playSound).not.toHaveBeenCalled();
    expect(alertsInsert).not.toHaveBeenCalled();
  });
});
