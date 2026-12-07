import { describe, expect, it } from 'vitest';
import {
  LIMITE_MAXIMO,
  LIMITE_PADRAO,
  descreverStatus,
  normalizarLimite,
  rotuloDoWebhook,
  urlDeWebhookValida,
} from '../webhookService';

describe('normalizarLimite', () => {
  it('usa o padrao quando nao informado', () => {
    expect(normalizarLimite()).toBe(LIMITE_PADRAO);
  });

  it('nunca passa do maximo', () => {
    expect(normalizarLimite(10_000)).toBe(LIMITE_MAXIMO);
  });

  it('nunca desce abaixo de 1', () => {
    expect(normalizarLimite(-5)).toBe(1);
  });

  it('descarta fracao', () => {
    expect(normalizarLimite(12.9)).toBe(12);
  });

  it('ignora NaN', () => {
    expect(normalizarLimite(Number.NaN)).toBe(LIMITE_PADRAO);
  });
});

describe('urlDeWebhookValida', () => {
  it('aceita http e https', () => {
    expect(urlDeWebhookValida('https://hooks.slack.com/services/x')).toBe(true);
    expect(urlDeWebhookValida('http://exemplo.com/h')).toBe(true);
  });

  it('recusa outros protocolos', () => {
    expect(urlDeWebhookValida('ftp://exemplo.com')).toBe(false);
    expect(urlDeWebhookValida('javascript:alert(1)')).toBe(false);
  });

  it('recusa texto que nao e URL', () => {
    expect(urlDeWebhookValida('nao sou url')).toBe(false);
  });
});

describe('rotuloDoWebhook', () => {
  it('mostra host e caminho', () => {
    expect(rotuloDoWebhook('https://hooks.slack.com/services/abc')).toBe(
      'hooks.slack.com/services/abc'
    );
  });

  it('devolve o proprio texto quando nao e URL', () => {
    expect(rotuloDoWebhook('quebrado')).toBe('quebrado');
  });
});

describe('descreverStatus', () => {
  it('traduz cada veredito', () => {
    expect(descreverStatus('delivered')).toBe('Entregue');
    expect(descreverStatus('rejected_by_target')).toBe('Recusado pelo destino');
    expect(descreverStatus('refused')).toBe('Bloqueado pelo sistema');
    expect(descreverStatus('error')).toBe('Falha de rede');
  });
});
