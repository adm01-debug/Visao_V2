import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const toastError = vi.fn();
const toastSuccess = vi.fn();

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));

import { StreamConfigPanel } from '../StreamConfigPanel';

function digitarUrl(url: string) {
  const campo = screen.getByPlaceholderText(/rtsp:\/\//i);
  fireEvent.change(campo, { target: { value: url } });
}

describe('StreamConfigPanel', () => {
  beforeEach(() => {
    toastError.mockReset();
    toastSuccess.mockReset();
  });

  it('sem verificador, o teste informa desconhecido em vez de sucesso', async () => {
    render(<StreamConfigPanel />);
    digitarUrl('http://exemplo.com/stream.m3u8');

    fireEvent.click(screen.getByRole('button', { name: /testar/i }));

    expect(await screen.findByText(/nao verificado/i)).toBeTruthy();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('mostra erro quando o verificador recusa o stream', async () => {
    const onTest = vi.fn().mockResolvedValue('error');
    render(<StreamConfigPanel onTest={onTest} />);
    digitarUrl('rtsp://192.168.1.10:554/live');

    fireEvent.click(screen.getByRole('button', { name: /testar/i }));

    await waitFor(() => expect(onTest).toHaveBeenCalledWith('rtsp://192.168.1.10:554/live'));
    expect(await screen.findByText(/falha na conexao/i)).toBeTruthy();
  });

  it('salvar entrega a configuracao ao pai e nao avisa "salvo" antes da gravacao', () => {
    const onSave = vi.fn();
    render(<StreamConfigPanel onSave={onSave} />);
    digitarUrl('rtsp://192.168.1.10:554/live');

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].url).toBe('rtsp://192.168.1.10:554/live');
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('salvar sem URL pede o endereco', () => {
    const onSave = vi.fn();
    render(<StreamConfigPanel onSave={onSave} />);

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('URL do stream \u00e9 obrigat\u00f3ria');
  });
});
