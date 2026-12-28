/**
 * `supabase.functions.invoke` devolve `FunctionsHttpError` com mensagem
 * genérica; a causa real fica no corpo da resposta, em `context`. Estes testes
 * travam a leitura desse corpo — sem ela o usuário vê "Edge Function returned a
 * non-2xx status code" no lugar de "SILICONFLOW_API_KEY is not configured".
 */
import { describe, it, expect } from 'vitest';
import { motivoDeErroDeEdge, motivoSincronoDeErro } from '@/lib/edgeErrorReason';

class ErroHttpFalso extends Error {
  context: Response;
  constructor(corpo: string, status = 500) {
    super('Edge Function returned a non-2xx status code');
    this.name = 'FunctionsHttpError';
    this.context = new Response(corpo, { status });
  }
}

describe('motivoDeErroDeEdge', () => {
  it('extrai a causa do campo `error` do corpo, não a mensagem genérica', async () => {
    const err = new ErroHttpFalso(
      JSON.stringify({ error: 'SILICONFLOW_API_KEY is not configured' })
    );
    expect(await motivoDeErroDeEdge(err)).toBe('SILICONFLOW_API_KEY is not configured');
  });

  it('aceita `message`, `detail` e `hint` como campos de causa', async () => {
    expect(
      await motivoDeErroDeEdge(new ErroHttpFalso(JSON.stringify({ message: 'sem cota' })))
    ).toBe('sem cota');
    expect(
      await motivoDeErroDeEdge(new ErroHttpFalso(JSON.stringify({ detail: 'rpc_failed' })))
    ).toBe('rpc_failed');
    expect(
      await motivoDeErroDeEdge(new ErroHttpFalso(JSON.stringify({ hint: 'reveja a chave' })))
    ).toBe('reveja a chave');
  });

  it('corpo não-JSON volta como texto truncado em 200 caracteres', async () => {
    const longo = 'x'.repeat(500);
    const r = await motivoDeErroDeEdge(new ErroHttpFalso(longo));
    expect(r).toHaveLength(200);
  });

  it('não consome o corpo: quem chamou ainda consegue ler a resposta', async () => {
    const err = new ErroHttpFalso(JSON.stringify({ error: 'falha x' }));
    await motivoDeErroDeEdge(err);
    await expect(err.context.json()).resolves.toEqual({ error: 'falha x' });
  });

  it('corpo vazio cai para a mensagem do erro', async () => {
    const err = new ErroHttpFalso('');
    expect(await motivoDeErroDeEdge(err)).toBe('Edge Function returned a non-2xx status code');
  });

  it('objeto `{ message }` que não é Error — o formato de `FunctionsError` — é lido', async () => {
    expect(await motivoDeErroDeEdge({ message: 'Failed to send a request' })).toBe(
      'Failed to send a request'
    );
  });

  it('erro sem nada legível devolve motivo desconhecido', async () => {
    expect(await motivoDeErroDeEdge({})).toBe('motivo desconhecido');
    expect(await motivoDeErroDeEdge(null)).toBe('motivo desconhecido');
  });

  it('string crua é aceita como motivo', async () => {
    expect(await motivoDeErroDeEdge('timeout')).toBe('timeout');
  });
});

describe('motivoSincronoDeErro', () => {
  it('ignora o corpo e usa a mensagem, para erro que não é de edge', () => {
    expect(motivoSincronoDeErro(new Error('Falha ao ler arquivo'))).toBe('Falha ao ler arquivo');
  });
});
