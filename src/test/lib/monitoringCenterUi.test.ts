import { describe, expect, it } from 'vitest';

import { MONITORING_CENTER_POLICY } from '@/lib/integrations/monitoringCenter';
import {
  descricaoRecuo,
  horaCurta,
  interpretarEnfileiramento,
  previaQuadro,
  quadroVisivel,
  resumoFila,
  rotuloStatus,
  validarContaCentral,
  varianteStatus,
  type FormularioConta,
} from '@/lib/integrations/monitoringCenterUi';

const FORM_OK: FormularioConta = {
  label: 'Sigma matriz',
  provider: 'sigma',
  accountCode: '1A2B',
  partitionCode: '00',
  receiverNumber: '1',
  linePrefix: '1',
  endpointUrl: 'https://receptora.exemplo.com.br/dc09',
  eventKinds: ['intrusion', 'camera_offline'],
  enabled: true,
};

describe('validarContaCentral', () => {
  it('aceita um cadastro completo', () => {
    expect(validarContaCentral(FORM_OK)).toEqual([]);
  });

  it('recusa nome vazio e conta fora do hexadecimal de 4 a 6 digitos', () => {
    const erros = validarContaCentral({ ...FORM_OK, label: '  ', accountCode: 'XYZ' });
    expect(erros).toContain('De um nome para identificar a central.');
    expect(erros).toContain('A conta deve ter de 4 a 6 digitos hexadecimais (0-9, A-F).');
  });

  it('recusa endpoint sem esquema http', () => {
    const erros = validarContaCentral({ ...FORM_OK, endpointUrl: 'receptora.exemplo.com' });
    expect(erros).toEqual(['O endpoint precisa comecar com http:// ou https://.']);
  });

  it('recusa lista de eventos vazia e evento sem codigo Contact ID', () => {
    expect(validarContaCentral({ ...FORM_OK, eventKinds: [] })).toEqual([
      'Selecione ao menos um tipo de evento para despachar.',
    ]);
    expect(validarContaCentral({ ...FORM_OK, eventKinds: ['invasao_inexistente'] })).toEqual([
      'Sem codigo Contact ID para: invasao_inexistente.',
    ]);
  });

  it('recusa particao, receptora e prefixo fora do formato', () => {
    const erros = validarContaCentral({
      ...FORM_OK,
      partitionCode: 'ABC',
      receiverNumber: '1234567',
      linePrefix: 'x',
    });
    expect(erros).toHaveLength(3);
  });

  it('aceita campos opcionais vazios (usa os padroes do protocolo)', () => {
    expect(
      validarContaCentral({ ...FORM_OK, partitionCode: '', receiverNumber: '', linePrefix: '' })
    ).toEqual([]);
  });
});

describe('previaQuadro', () => {
  const conta = {
    accountCode: '1A2B',
    partitionCode: '00',
    receiverNumber: '1',
    linePrefix: '1',
  };
  const at = new Date('2026-12-07T18:30:00.000Z');

  it('monta o quadro DC-09 com o codigo Contact ID do evento', () => {
    const quadro = previaQuadro(conta, 'panic', 7, at);
    expect(quadro).not.toBeNull();
    expect(quadro).toContain('"ADM-CID"0007R000001L000001#1A2B[#1A2B|1120 00 000]');
    expect(quadro?.startsWith('\n')).toBe(true);
    expect(quadro?.endsWith('\r')).toBe(true);
  });

  it('e determinista para o mesmo instante e sequencia', () => {
    expect(previaQuadro(conta, 'camera_offline', 3, at)).toBe(
      previaQuadro(conta, 'camera_offline', 3, at)
    );
  });

  it('usa o qualificador de restauro para eventos de normalizacao', () => {
    expect(previaQuadro(conta, 'camera_online', 1, at)).toContain('|3380 00 000]');
  });

  it('devolve null para evento desconhecido', () => {
    expect(previaQuadro(conta, 'nao_existe', 1, at)).toBeNull();
  });

  it('aplica padroes quando a conta nao informou particao/receptora', () => {
    expect(
      previaQuadro(
        { accountCode: 'ABCD', partitionCode: ' ', receiverNumber: '', linePrefix: '' },
        'heartbeat',
        1,
        at
      )
    ).toContain('[#ABCD|1602 00 000]');
  });
});

describe('quadroVisivel', () => {
  it('troca os caracteres de controle por rotulos legiveis', () => {
    expect(quadroVisivel('\n0A0B"ADM-CID"\r')).toBe('LF 0A0B"ADM-CID"CR');
  });
});

describe('resumoFila', () => {
  const agora = new Date('2026-12-07T18:30:00.000Z');

  it('conta por estado e aponta a proxima tentativa vencida', () => {
    const resumo = resumoFila(
      [
        { status: 'pending', next_attempt_at: '2026-12-07T18:29:00.000Z', attempts: 0 },
        { status: 'pending', next_attempt_at: '2026-12-07T18:45:00.000Z', attempts: 0 },
        { status: 'claimed', next_attempt_at: '2026-12-07T18:31:00.000Z', attempts: 1 },
        { status: 'delivered', next_attempt_at: '2026-12-07T18:00:00.000Z', attempts: 0 },
        { status: 'failed', next_attempt_at: '2026-12-07T18:00:00.000Z', attempts: 5 },
        { status: 'expired', next_attempt_at: '2026-12-07T18:00:00.000Z', attempts: 5 },
      ],
      agora
    );
    expect(resumo).toEqual({
      total: 6,
      pendentes: 3,
      entregues: 1,
      falharam: 1,
      expirados: 1,
      atrasados: 1,
      proximaTentativaIso: '2026-12-07T18:29:00.000Z',
    });
  });

  it('fila vazia nao aponta proxima tentativa', () => {
    expect(resumoFila([], agora)).toMatchObject({
      total: 0,
      pendentes: 0,
      proximaTentativaIso: null,
    });
  });

  it('ignora data invalida em vez de quebrar a tela', () => {
    const resumo = resumoFila(
      [{ status: 'pending', next_attempt_at: 'nao-e-data', attempts: 0 }],
      agora
    );
    expect(resumo.pendentes).toBe(1);
    expect(resumo.atrasados).toBe(0);
    expect(resumo.proximaTentativaIso).toBeNull();
  });
});

describe('rotulos de status', () => {
  it('traduz os estados conhecidos e preserva os desconhecidos', () => {
    expect(rotuloStatus('pending')).toBe('Na fila');
    expect(rotuloStatus('delivered')).toBe('Entregue');
    expect(rotuloStatus('desconhecido')).toBe('desconhecido');
    expect(varianteStatus('delivered')).toBe('default');
    expect(varianteStatus('failed')).toBe('destructive');
    expect(varianteStatus('expired')).toBe('outline');
    expect(varianteStatus('claimed')).toBe('secondary');
  });
});

describe('descricaoRecuo', () => {
  it('respeita a escada exponencial e o teto da politica', () => {
    expect(descricaoRecuo(1)).toBe(`${MONITORING_CENTER_POLICY.baseBackoffSeconds} s`);
    expect(descricaoRecuo(2)).toBe('30 s');
    expect(descricaoRecuo(99)).toBe('10 min');
  });
});

describe('interpretarEnfileiramento', () => {
  it('reconhece o evento aceito', () => {
    const veredito = interpretarEnfileiramento({ queued: true, dispatch_id: 'abc', code: '120' });
    expect(veredito.enfileirado).toBe(true);
    expect(veredito.mensagem).toContain('1 minuto');
  });

  it('explica por que nada entrou na fila', () => {
    expect(interpretarEnfileiramento({ queued: false, reason: 'account_disabled' })).toEqual({
      enfileirado: false,
      mensagem: 'A central esta desligada; ligue-a antes de testar.',
    });
    expect(
      interpretarEnfileiramento({ queued: false, reason: 'event_not_subscribed' }).mensagem
    ).toContain('nao assina');
  });

  it('cita a janela de deduplicacao da politica', () => {
    expect(interpretarEnfileiramento({ queued: false, reason: 'deduplicated' }).mensagem).toContain(
      `${Math.round(MONITORING_CENTER_POLICY.dedupeWindowSeconds / 60)} min`
    );
  });

  it('nao quebra com retorno inesperado', () => {
    expect(interpretarEnfileiramento(null)).toEqual({
      enfileirado: false,
      mensagem: 'Nao enfileirado (sem_motivo).',
    });
    expect(interpretarEnfileiramento({ queued: false, reason: 'xpto' }).mensagem).toBe(
      'Nao enfileirado (xpto).'
    );
  });
});

describe('horaCurta', () => {
  it('tolera nulo e data invalida', () => {
    expect(horaCurta(null)).toBe('-');
    expect(horaCurta('lixo')).toBe('-');
    expect(horaCurta('2026-12-07T18:30:00.000Z')).not.toBe('-');
  });
});
