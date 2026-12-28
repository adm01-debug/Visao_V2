import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('@/hooks/useZoneDetection', () => ({ useZoneDetection: () => ({ zones: [] }) }));
vi.mock('@/components/VideoStreamPlayer', () => ({ VideoStreamPlayer: () => <div /> }));

import { CameraStreamCard, type UICameraData } from '../CameraStreamCard';
import { FiltroDeCameraAtivo } from '../FiltroDeCameraAtivo';
import { defaultSettings } from '../DashboardTypes';
import { cameraNoAr } from '@/lib/cameraStatus';

function cartao(status: UICameraData['status']) {
  render(
    <CameraStreamCard
      camera={{
        id: 'cam-1',
        name: 'Portaria',
        location: 'Entrada',
        status,
        detectedPeople: 0,
        alerts: 0,
        latitude: null,
        longitude: null,
        streamProtocol: 'hls',
      }}
      isSelected={false}
      onClick={vi.fn()}
      settings={defaultSettings}
    />
  );
}

describe('câmera em atenção', () => {
  it('só offline está fora do ar', () => {
    expect(['online', 'alert', 'warning', 'offline'].map((s) => cameraNoAr(s as never))).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(cameraNoAr(undefined)).toBe(false);
  });

  it('mostra ATENÇÃO, e não OFFLINE', () => {
    cartao('warning');
    expect(screen.getByText('ATENÇÃO')).toBeInTheDocument();
    expect(screen.queryByText('OFFLINE')).toBeNull();
  });

  it('câmera offline continua OFFLINE e online continua AO VIVO', () => {
    cartao('offline');
    expect(screen.getByText('OFFLINE')).toBeInTheDocument();
    cartao('online');
    expect(screen.getByText('AO VIVO')).toBeInTheDocument();
  });
});

describe('filtro de alertas por câmera', () => {
  it('diz qual câmera filtra e deixa limpar', () => {
    const onLimpar = vi.fn();
    render(<FiltroDeCameraAtivo nomeDaCamera="Portaria" onLimpar={onLimpar} />);
    expect(screen.getByRole('status')).toHaveTextContent('Filtrando por: Portaria');
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtro de câmera' }));
    expect(onLimpar).toHaveBeenCalledTimes(1);
  });
});
