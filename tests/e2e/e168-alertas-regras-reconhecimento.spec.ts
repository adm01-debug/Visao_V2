/**
 * E168 — Alertas, regras e análise de reconhecimento sem gravar em produção.
 *
 * Mesma trave do E167: as telas de alerta e de avaliação de detecção abrem com
 * toda escrita do Supabase bloqueada (`503`). O que se prova aqui é que estas
 * páginas **leem** no máximo `alerts`/`alert_rules`/`detection_reviews`, e que
 * abrir ou filtrar nunca emite `POST`/`PATCH`/`PUT`/`DELETE`.
 *
 * No fluxo de avaliação a escrita é o ponto crítico: um clique em "acerto" ou
 * "erro" grava `detection_reviews`. O teste abre a tela, confirma que ela
 * renderiza, e **não** clica nos botões — o bloqueio garante que, se algum
 * efeito colateral os disparasse sozinho, a escrita seria capturada e o teste
 * falharia.
 */
import { test as base, expect, type Page } from '@playwright/test';
import { gotoAuthenticated } from './helpers/authSession';

const METODOS_DE_ESCRITA = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

async function bloquearEscritas(page: Page): Promise<{ escritas: string[] }> {
  const escritas: string[] = [];
  await page.route('**/rest/v1/**', async (rota) => {
    const req = rota.request();
    if (!METODOS_DE_ESCRITA.has(req.method())) return rota.continue();

    escritas.push(`${req.method()} ${new URL(req.url()).pathname}`);
    await rota.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 'e2e_escrita_bloqueada',
        message: 'E168: teste de tela não escreve em banco',
      }),
    });
  });
  return { escritas };
}

const telas = [
  { rota: '/alerts', titulo: /Alerta/i },
  { rota: '/automation-rules', titulo: /Regra|Automa/i },
  { rota: '/recognition-analytics', titulo: /Reconhecimento/i },
  { rota: '/evaluation', titulo: /Avalia[cç][aã]o/i },
] as const;

const test = base;

test.describe('E168 — alertas, regras e reconhecimento', () => {
  test.skip(
    () => !process.env.E2E_TEST_EMAIL || !process.env.E2E_TEST_PASSWORD,
    'E2E_TEST_EMAIL/E2E_TEST_PASSWORD ausentes'
  );

  for (const tela of telas) {
    test(`${tela.rota} carrega sem escrever no banco`, async ({ page }) => {
      const { escritas } = await bloquearEscritas(page);

      const autenticado = await gotoAuthenticated(page, tela.rota);
      test.skip(!autenticado, 'sem sessão E2E utilizável');
      if (!autenticado) return;

      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(tela.titulo, {
        timeout: 20_000,
      });

      expect(escritas, `escritas capturadas em ${tela.rota}`).toEqual([]);
    });
  }
});
