/**
 * E167 — Câmeras, zonas e configuração de stream sem gravar em produção.
 *
 * A regra que este arquivo protege: **nenhuma tela do inventário pode emitir
 * escrita** (`POST`/`PATCH`/`PUT`/`DELETE` em `/rest/v1/*`). O padrão antigo dos
 * testes de tela era abrir estas páginas apontando para o projeto de nuvem, e
 * um clique em "Adicionar" ou "Salvar" ia direto para a produção.
 *
 * Como prova sem depender do banco estar semeado: o navegador sobe, entra com a
 * sessão do `global-setup` (ou é pulado com mensagem clara, quando não há
 * credencial), intercepta **toda** requisição de escrita do Supabase e a
 * bloqueia com `503`. A página precisa continuar renderizando o cabeçalho em vez
 * de quebrar — ou seja, erro de leitura é tratado, erro de escrita nunca chega
 * ao servidor.
 *
 * Complemento: o formulário de criação abre, mas **nada** é enviado enquanto o
 * teste não confirma; nenhum `POST /rest/v1/cameras` aparece na lista.
 */
import { test as base, expect, type Page } from '@playwright/test';
import { gotoAuthenticated } from './helpers/authSession';

const METODOS_DE_ESCRITA = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

interface EscritasRegistradas {
  escritas: string[];
}

/** Intercepta todo `/rest/v1/*` e bloqueia qualquer escrita. */
async function bloquearEscritas(page: Page): Promise<EscritasRegistradas> {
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
        message: 'E167: teste de tela não escreve em banco',
      }),
    });
  });
  return { escritas };
}

const telas = [
  { rota: '/cameras', titulo: /C[âa]meras/i },
  { rota: '/zones', titulo: /Zona/i },
  { rota: '/stream-settings', titulo: /Configura[cç][aã]o de Streams/i },
] as const;

const test = base;

test.describe('E167 — inventário de câmeras, zonas e streams', () => {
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

  test('o botão Adicionar abre o cadastro sem enviar nada', async ({ page }) => {
    await page.route('**/rest/v1/**', async (rota) => {
      if (METODOS_DE_ESCRITA.has(rota.request().method())) {
        throw new Error(`E167: escrita inesperada em ${rota.request().url()}`);
      }
      return rota.continue();
    });

    const autenticado = await gotoAuthenticated(page, '/cameras');
    test.skip(!autenticado, 'sem sessão E2E utilizável');
    if (!autenticado) return;

    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/C[âa]meras/i, {
      timeout: 20_000,
    });

    const adicionar = page
      .getByRole('button', { name: /Adicionar c[âa]mera|^Adicionar$/i })
      .first();
    test.skip((await adicionar.count()) === 0, 'papel de teste sem permissão cameras.manage');
    if ((await adicionar.count()) === 0) return;

    await adicionar.click();
    await expect(page.locator('[role="dialog"]').first()).toBeVisible({ timeout: 10_000 });
    // Fecha sem salvar: o formulário não pode ter enviado nada.
    await page.keyboard.press('Escape');
  });
});
