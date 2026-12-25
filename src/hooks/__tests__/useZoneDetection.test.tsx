import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useZoneDetection } from '../useZoneDetection';
import type { Zone } from '@/types/zones/types';

const createEventMock = vi.fn();

vi.mock('../zone-detection/useZoneCRUD', () => ({
  useZoneCRUD: () => ({
    addZone: vi.fn(),
    updateZone: vi.fn(),
    removeZone: vi.fn(),
    toggleZone: vi.fn(),
  }),
}));

vi.mock('../zone-detection/useZoneEventCreator', () => ({
  useZoneEventCreator: () => ({ createEvent: createEventMock }),
}));

function makeZone(overrides: Partial<Zone> = {}): Zone {
  return {
    id: 'zone-1',
    cameraId: 'cam-1',
    name: 'Portaria',
    type: 'restricted',
    geometry: {
      shape: 'rectangle',
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ],
    },
    color: '#f00',
    opacity: 0.5,
    enabled: true,
    config: {},
    rules: [],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  } as Zone;
}

const personInside = {
  id: 'p1',
  type: 'person' as const,
  boundingBox: { x: 40, y: 40, width: 10, height: 10 },
  confidence: 0.9,
};

const personOutside = {
  id: 'p1',
  type: 'person' as const,
  boundingBox: { x: 500, y: 500, width: 10, height: 10 },
  confidence: 0.9,
};

describe('useZoneDetection', () => {
  beforeEach(() => {
    createEventMock.mockClear();
  });

  it('inicia com estado vazio e sem eventos', () => {
    const { result } = renderHook(() => useZoneDetection({ cameraId: 'cam-1' }));

    expect(result.current.zones).toEqual([]);
    expect(result.current.trackedObjects.size).toBe(0);
    expect(result.current.stats.size).toBe(0);
    expect(result.current.recentEvents).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('expõe as zonas iniciais recebidas', () => {
    const zone = makeZone();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone] })
    );

    expect(result.current.zones).toHaveLength(1);
    expect(result.current.zones[0]!.id).toBe('zone-1');
  });

  it('registra entrada, cria evento e conta a ocupacao', () => {
    const zone = makeZone();
    const onEnter = vi.fn();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone], onEnter })
    );

    act(() => {
      result.current.processDetections([personInside]);
    });

    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onEnter.mock.calls[0]![0].id).toBe('zone-1');
    expect(onEnter.mock.calls[0]![1].id).toBe('p1');
    expect(createEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'zone-1' }),
      'enter',
      expect.objectContaining({ id: 'p1' }),
      1,
      undefined
    );

    const stats = result.current.stats.get('zone-1');
    expect(stats?.currentOccupancy).toBe(1);
    expect(stats?.countIn).toBe(1);
    expect(stats?.maxOccupancyToday).toBe(1);
    expect(stats?.currentObjects).toHaveLength(1);
  });

  it('registra saida, conta a saida e zera a ocupacao', () => {
    const zone = makeZone();
    const onExit = vi.fn();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone], onExit })
    );

    act(() => {
      result.current.processDetections([personInside]);
    });
    act(() => {
      result.current.processDetections([personOutside]);
    });

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(createEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'zone-1' }),
      'exit',
      expect.objectContaining({ id: 'p1' }),
      expect.any(Number),
      undefined
    );

    const stats = result.current.stats.get('zone-1');
    expect(stats?.currentOccupancy).toBe(0);
    expect(stats?.countIn).toBe(1);
    expect(stats?.countOut).toBe(1);
    expect(stats?.currentObjects).toEqual([]);
  });

  it('ignora zonas desabilitadas', () => {
    const zone = makeZone({ enabled: false });
    const onEnter = vi.fn();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone], onEnter })
    );

    act(() => {
      result.current.processDetections([personInside]);
    });

    expect(onEnter).not.toHaveBeenCalled();
    expect(createEventMock).not.toHaveBeenCalled();
  });

  it('dispara alerta quando a ocupacao maxima e atingida', () => {
    const zone = makeZone({ type: 'occupancy', config: { maxOccupancy: 1 } });
    const onMaxOccupancy = vi.fn();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone], onMaxOccupancy })
    );

    act(() => {
      result.current.processDetections([personInside]);
    });

    expect(onMaxOccupancy).toHaveBeenCalledTimes(1);
    expect(onMaxOccupancy.mock.calls[0]![1]).toBe(1);
    expect(createEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'zone-1' }),
      'occupancy',
      expect.any(Object),
      1,
      true
    );
  });

  it('resetStats devolve a zona ao estado zerado', () => {
    const zone = makeZone();
    const { result } = renderHook(() =>
      useZoneDetection({ cameraId: 'cam-1', initialZones: [zone] })
    );

    act(() => {
      result.current.processDetections([personInside]);
    });
    expect(result.current.stats.get('zone-1')?.countIn).toBe(1);

    act(() => {
      result.current.resetStats('zone-1');
    });

    const stats = result.current.stats.get('zone-1');
    expect(stats?.countIn).toBe(0);
    expect(stats?.currentOccupancy).toBe(0);
    expect(stats?.currentObjects).toEqual([]);
  });
});
