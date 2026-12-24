/**
 * O alerta crítico ficava mudo: `notificationTypes.ts` apontava para
 * `/sounds/critical.mp3`, arquivo que nunca existiu em `public/sounds/`. E os
 * outros dois caminhos de som baixavam o áudio de `assets.mixkit.co` — num
 * produto de vigilância, alarme que depende de CDN de terceiro fica mudo quando
 * o host cai ou o firewall do cliente o bloqueia.
 *
 * Estes testes travam as duas coisas: todo caminho declarado tem arquivo em
 * disco, e nenhum deles aponta para fora do site.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SONS_DE_ALERTA, VOLUME_PADRAO, type ChaveDeSom } from '@/lib/alertSoundAssets';
import { ALERT_SOUNDS, DEFAULT_NOTIFICATION_CONFIG } from '@/hooks/notifications/notificationTypes';

const RAIZ_PUBLICA = join(process.cwd(), 'public');

function caminhoEmDisco(url: string): string {
  return join(RAIZ_PUBLICA, url.replace(/^\//, ''));
}

const entradas = Object.entries(SONS_DE_ALERTA) as [ChaveDeSom, string][];

describe('SONS_DE_ALERTA', () => {
  it('declara os quatro papéis de som', () => {
    expect(entradas.map(([k]) => k).sort()).toEqual(['aviso', 'critico', 'notificacao', 'sucesso']);
  });

  it.each(entradas)('o arquivo de "%s" existe em public/ (%s)', (_papel, url) => {
    const caminho = caminhoEmDisco(url);
    expect(existsSync(caminho), `arquivo ausente: ${caminho}`).toBe(true);
    // Um mp3 de zero byte passaria pelo existsSync e tocaria silêncio.
    expect(statSync(caminho).size, `arquivo vazio: ${caminho}`).toBeGreaterThan(1000);
  });

  it.each(entradas)('o caminho de "%s" é local, não um host externo', (_papel, url) => {
    expect(url.startsWith('/sounds/')).toBe(true);
    expect(url).not.toMatch(/^https?:/);
    expect(url).not.toMatch(/mixkit/);
  });

  it('dá volume maior ao crítico que à notificação comum', () => {
    expect(VOLUME_PADRAO.critico).toBeGreaterThan(VOLUME_PADRAO.notificacao);
    for (const [papel, v] of Object.entries(VOLUME_PADRAO)) {
      expect(v, papel).toBeGreaterThan(0);
      expect(v, papel).toBeLessThanOrEqual(1);
    }
  });
});

describe('ALERT_SOUNDS', () => {
  it('não aponta mais para o critical.mp3 inexistente', () => {
    expect(ALERT_SOUNDS.critical).not.toBe('/sounds/critical.mp3');
    expect(existsSync(caminhoEmDisco(ALERT_SOUNDS.critical))).toBe(true);
  });

  it('tem arquivo em disco para todas as chaves, incluindo o aviso que faltava', () => {
    expect(Object.keys(ALERT_SOUNDS).sort()).toEqual(['critical', 'default', 'success', 'warning']);
    for (const [chave, url] of Object.entries(ALERT_SOUNDS)) {
      expect(existsSync(caminhoEmDisco(url)), `${chave} -> ${url}`).toBe(true);
    }
  });

  it('distingue o som crítico do som de notificação comum', () => {
    expect(ALERT_SOUNDS.critical).not.toBe(ALERT_SOUNDS.default);
  });

  it('o som padrão da configuração também existe em disco', () => {
    expect(existsSync(caminhoEmDisco(DEFAULT_NOTIFICATION_CONFIG.soundUrl))).toBe(true);
  });
});
