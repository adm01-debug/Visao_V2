import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ insert: vi.fn(async () => ({ error: null })) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ insert: h.insert }) },
}));

import { useAnalysisPersistence } from '../useAnalysisPersistence';

const alerta = { type: 'intrusion', severity: 'high', message: 'Pessoa na doca' } as never;

beforeEach(() => vi.clearAllMocks());

describe('useAnalysisPersistence', () => {
  it('grava o alerta ligado à câmera que o gerou', async () => {
    const { result } = renderHook(() => useAnalysisPersistence('cam-1', 'Doca', true, false));
    await result.current.createAlertInDatabase(alerta, {} as never);
    expect(h.insert).toHaveBeenCalledWith([
      expect.objectContaining({ camera_id: 'cam-1', camera_name: 'Doca', severity: 'high' }),
    ]);
  });

  it('não grava quando os alertas estão desligados', async () => {
    const { result } = renderHook(() => useAnalysisPersistence('cam-1', 'Doca', false, false));
    await result.current.createAlertInDatabase(alerta, {} as never);
    expect(h.insert).not.toHaveBeenCalled();
  });
});
