import { describe, expect, it } from 'vitest';
import { mapDbCameraToUI } from '../types';
import type { DbCamera } from '@/hooks/useCameras';

function camera(extra: Partial<DbCamera>): DbCamera {
  return {
    id: 'cam-1',
    name: 'Portaria',
    location: 'Entrada',
    status: 'online',
    stream_url: 'rtsp://192.168.1.10:554/live',
    substream_url: null,
    last_activity: null,
    detected_people: 0,
    alerts_count: 0,
    latitude: null,
    longitude: null,
    ...extra,
  } as unknown as DbCamera;
}

describe('mapDbCameraToUI', () => {
  it('usa o substream HTTP quando ele existe (o navegador toca)', () => {
    const ui = mapDbCameraToUI(camera({ substream_url: 'https://midia.local/cam1/index.m3u8' }));
    expect(ui.streamUrl).toBe('https://midia.local/cam1/index.m3u8');
  });

  it('nunca devolve o stream_url RTSP ao navegador', () => {
    expect(mapDbCameraToUI(camera({})).streamUrl).toBeUndefined();
  });

  it('substream RTSP tambem nao vaza: fica sem video', () => {
    const ui = mapDbCameraToUI(camera({ substream_url: 'rtsp://192.168.1.10:554/sub' }));
    expect(ui.streamUrl).toBeUndefined();
  });

  it('sem substream nenhum fica sem video', () => {
    expect(mapDbCameraToUI(camera({ substream_url: null })).streamUrl).toBeUndefined();
  });
});
