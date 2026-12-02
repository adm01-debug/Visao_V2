/**
 * XSS armazenado no popup do mapa de câmeras.
 *
 * O popup era montado com `setHTML()` interpolando `camera.name` e
 * `camera.location` crus. O nome é digitado pelo usuário em `AddCameraDialog`,
 * sem validação, e o CSP do app traz `'unsafe-inline'` em `script-src`, logo
 * não barraria o payload. Uma câmera chamada `<img src=x onerror=...>`
 * executava no navegador de quem abrisse o mapa, com acesso ao token de sessão
 * no `localStorage`.
 *
 * Estes testes fixam que o valor é tratado como TEXTO, nunca como marcação.
 */
import { describe, expect, it } from 'vitest';
import { construirConteudoDoPopup, type Camera } from '@/components/cameraMapPopup';

function camera(over: Partial<Camera> = {}): Camera {
  return {
    id: 'cam-1',
    name: 'Portaria',
    location: 'Entrada',
    status: 'online',
    ...over,
  };
}

const PAYLOADS = [
  '<img src=x onerror="window.__xss=1">',
  '<script>window.__xss=1</script>',
  '"><svg/onload=window.__xss=1>',
  '<iframe src=javascript:window.__xss=1></iframe>',
  '<a href="javascript:window.__xss=1">clique</a>',
];

describe('popup do mapa de câmeras', () => {
  it('mostra nome e local como texto legível', () => {
    const el = construirConteudoDoPopup(camera({ name: 'Doca 3', location: 'Galpão B' }));
    expect(el.textContent).toContain('Doca 3');
    expect(el.textContent).toContain('Galpão B');
  });

  it.each(PAYLOADS)('nao interpreta marcacao vinda do NOME: %s', (payload) => {
    const el = construirConteudoDoPopup(camera({ name: payload }));
    // Nenhum elemento executável foi criado...
    expect(el.querySelector('img, script, svg, iframe, a')).toBeNull();
    // ...e o payload aparece como texto, provando que não foi engolido em silêncio.
    expect(el.textContent).toContain(payload);
  });

  it.each(PAYLOADS)('nao interpreta marcacao vinda do LOCAL: %s', (payload) => {
    const el = construirConteudoDoPopup(camera({ location: payload }));
    expect(el.querySelector('img, script, svg, iframe, a')).toBeNull();
    expect(el.textContent).toContain(payload);
  });

  it('o popup inteiro nao tem nenhum elemento alem dos 3 previstos', () => {
    const el = construirConteudoDoPopup(
      camera({ name: '<b>x</b>', location: '<i>y</i>', status: 'alert' })
    );
    const tags = Array.from(el.querySelectorAll('*')).map((e) => e.tagName);
    expect(tags).toEqual(['STRONG', 'P', 'SPAN']);
  });

  it('traduz o status em vez de vazar o valor cru', () => {
    expect(construirConteudoDoPopup(camera({ status: 'offline' })).textContent).toContain(
      'Offline'
    );
    expect(construirConteudoDoPopup(camera({ status: 'alert' })).textContent).toContain('Alerta');
    expect(construirConteudoDoPopup(camera({ status: 'warning' })).textContent).toContain(
      'Atenção'
    );
  });
});
