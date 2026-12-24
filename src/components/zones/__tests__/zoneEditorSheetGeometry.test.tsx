/**
 * `src/lib/zoneGeometry.ts` nasceu na Onda 3 ("Rejeita polígonos degenerados antes
 * de persistir") com teste próprio e nunca foi chamado: `ZoneEditorSheet.tsx`
 * validava só `coordinates.length < 2`, então polígono auto-cruzado, com vértice
 * repetido ou área ~0 era gravado em `public.zones`. A edge que consome essa
 * geometria depois (`supabase/functions/_shared/zoneMatcher.ts`, ponto-em-polígono)
 * dá resultado indefinido nesse caso.
 *
 * Estes testes travam o gate: desenho inválido não salva, desenho válido salva com
 * os vértices já deduplicados.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// src/test/setup.ts nao define ResizeObserver e o Slider de opacidade do sheet
// usa @radix-ui/react-use-size, que o exige.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

const onSave = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();

let pontosDesenhados: { x: number; y: number }[] = [];

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));
vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));
vi.mock('@/components/VideoStreamPlayer', () => ({
  VideoStreamPlayer: ({ streamUrl }: { streamUrl?: string | null }) => (
    <div data-testid="player" data-stream-url={streamUrl ?? ''} />
  ),
}));
vi.mock('@/components/ZoneEditor', () => ({
  ZoneEditor: ({
    onZoneCreated,
  }: {
    onZoneCreated: (z: { geometry?: { points: { x: number; y: number }[] } }) => void;
  }) => (
    <button type="button" onClick={() => onZoneCreated({ geometry: { points: pontosDesenhados } })}>
      desenhar
    </button>
  ),
}));

import { ZoneEditorSheet } from '@/components/zones/ZoneEditorSheet';

const CAMERA = { id: 'cam-1', name: 'Portaria', stream_url: null, stream_protocol: 'hls' };

// Laço assimétrico: os segmentos (0,0)-(1,1) e (1,0)-(0,0.3) se cruzam em
// ~(0.23, 0.23). O laço simétrico não serve de fixture: a área de shoelace dá
// zero e o erro que aparece primeiro é o de área, não o de auto-cruzamento.
const AUTO_CRUZADO = [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
  { x: 1, y: 0 },
  { x: 0, y: 0.3 },
];
const QUADRADO_COM_VERTICE_REPETIDO = [
  { x: 0.1, y: 0.1 },
  { x: 0.1, y: 0.1 },
  { x: 0.9, y: 0.1 },
  { x: 0.9, y: 0.9 },
  { x: 0.1, y: 0.9 },
];
const AREA_ZERO = [
  { x: 0.5, y: 0.5 },
  { x: 0.5001, y: 0.5 },
  { x: 0.5, y: 0.5001 },
];

async function montarEDesenhar(pontos: { x: number; y: number }[]) {
  pontosDesenhados = pontos;
  const user = userEvent.setup();
  render(<ZoneEditorSheet isOpen onClose={vi.fn()} camera={CAMERA} zone={null} onSave={onSave} />);
  await user.click(screen.getByRole('button', { name: 'Polígono' }));
  await user.click(screen.getByRole('button', { name: 'desenhar' }));
  return user;
}

beforeEach(() => {
  onSave.mockReset();
  onSave.mockResolvedValue(undefined);
  toastError.mockReset();
  toastSuccess.mockReset();
});

describe('ZoneEditorSheet — gate de geometria', () => {
  it('polígono auto-cruzado mostra o erro e desabilita o botão de criar', async () => {
    await montarEDesenhar(AUTO_CRUZADO);

    expect(await screen.findByRole('alert')).toHaveTextContent('auto-cruzar');
    expect(screen.getByRole('button', { name: 'Criar Zona' })).toBeDisabled();
    expect(toastError).toHaveBeenCalledWith('Polígono não pode se auto-cruzar');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('polígono de área desprezível é rejeitado', async () => {
    await montarEDesenhar(AREA_ZERO);

    expect(await screen.findByRole('alert')).toHaveTextContent('muito pequena');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('polígono válido salva com os vértices duplicados removidos', async () => {
    const user = await montarEDesenhar(QUADRADO_COM_VERTICE_REPETIDO);

    expect(screen.queryByRole('alert')).toBeNull();
    await user.type(screen.getByLabelText('Nome da Zona *'), 'Pátio');
    await user.click(screen.getByRole('button', { name: 'Criar Zona' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const salvo = onSave.mock.calls[0]![0] as {
      points: { shape: string; coordinates: { x: number; y: number }[] };
    };
    expect(salvo.points.shape).toBe('polygon');
    // 5 pontos desenhados, 4 persistidos: o vértice repetido saiu
    expect(salvo.points.coordinates).toHaveLength(4);
  });
});

/**
 * A #366 tirou `cameras.stream_url` das telas (é a URL do cofre, barrada pelo gate
 * `check-no-plain-rtsp`), mas deixou o ternário do preview com a MESMA condição nos
 * dois ramos: `camera?.thumbnail ? <VideoStreamPlayer/> : camera?.thumbnail ? <img/>`.
 * O `<img>` virou inalcançável e o player montava sem `streamUrl`, então
 * `urlEfetivaDoStream` devolvia '' ("sem URL, sem vídeo") — a tela de desenhar zona
 * ficava com retângulo vazio em vez da imagem da câmera.
 */
describe('ZoneEditorSheet — preview da câmera', () => {
  it('com substream público, monta o player com essa URL', () => {
    render(
      <ZoneEditorSheet
        isOpen
        onClose={vi.fn()}
        camera={{ ...CAMERA, substream_url: 'https://mtx/hls/cam1.m3u8', thumbnail: null }}
        zone={null}
        onSave={onSave}
      />
    );

    expect(screen.getByTestId('player')).toHaveAttribute(
      'data-stream-url',
      'https://mtx/hls/cam1.m3u8'
    );
    expect(screen.queryByAltText('Portaria')).toBeNull();
  });

  it('sem substream mas com thumbnail, cai na imagem em vez de player vazio', () => {
    render(
      <ZoneEditorSheet
        isOpen
        onClose={vi.fn()}
        camera={{ ...CAMERA, substream_url: null, thumbnail: 'https://bucket/cam-1.jpg' }}
        zone={null}
        onSave={onSave}
      />
    );

    expect(screen.getByAltText('Portaria')).toHaveAttribute('src', 'https://bucket/cam-1.jpg');
    expect(screen.queryByTestId('player')).toBeNull();
  });

  it('sem substream e sem thumbnail, não monta player nem imagem', () => {
    render(
      <ZoneEditorSheet
        isOpen
        onClose={vi.fn()}
        camera={{ ...CAMERA, substream_url: null, thumbnail: null }}
        zone={null}
        onSave={onSave}
      />
    );

    expect(screen.queryByTestId('player')).toBeNull();
    expect(screen.queryByAltText('Portaria')).toBeNull();
  });
});
