import { test as base, expect, type Page } from '@playwright/test';
import { getRotasComMinRole, type PapelDeAcesso } from './helpers/rotasComMinRole';

/**
 * E044 (N-398) — Prova que um papel menor não abre as telas de administração.
 *
 * Os E2E do projeto elevam a conta de teste a admin (`E2E_ALLOW_ADMIN_ROLE`),
 * então nenhum cenário via um papel menor. Aqui o papel é forjado **no
 * navegador**: a resposta de `user_roles` (a consulta do `useUserRole`) é
 * trocada pela lista de papéis que o cenário quer, e o teste parte de uma
 * sessão já autenticada.
 *
 * As rotas e o papel mínimo de cada uma vêm de `src/App.tsx` (helper), nunca de
 * lista à mão: rota nova com `minRole` entra no teste sozinha.
 *
 * Fora de escopo, de propósito: a RLS do banco. Este teste exercita o guard da
 * rota, não o isolamento de dados.
 */

const HIERARQUIA: Record<PapelDeAcesso, number> = {
  viewer: 25,
  operator: 50,
  manager: 75,
  admin: 100,
};

const rotas = getRotasComMinRole();

const test = base;

/** Faz a consulta de papel responder com `papel` em toda navegação. */
async function forjarPapel(page: Page, papel: PapelDeAcesso) {
  await page.route('**/rest/v1/user_roles**', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ role: papel }]),
    })
  );
}

/** Autentica de fato pela tela de login (a conta de teste é admin no banco). */
async function entrar(page: Page) {
  await page.goto('/auth');
  await page.locator('input[type="email"], input[name="email"]').fill(process.env.E2E_TEST_EMAIL!);
  await page.locator('input[type="password"]').first().fill(process.env.E2E_TEST_PASSWORD!);
  await page.locator('button[type="submit"]').first().click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30000 });
}

test.describe('E044 — papel menor não alcança rota de papel maior', () => {
  test.skip(
    () => !process.env.E2E_TEST_EMAIL || !process.env.E2E_TEST_PASSWORD,
    'E2E_TEST_EMAIL/E2E_TEST_PASSWORD ausentes'
  );

  for (const papel of ['viewer', 'operator'] as const) {
    test.describe(`papel ${papel}`, () => {
      test.beforeEach(async ({ page }) => {
        await entrar(page);
        await forjarPapel(page, papel);
      });

      for (const rota of rotas) {
        if (HIERARQUIA[rota.minRole] <= HIERARQUIA[papel]) continue;

        test(`${rota.minRole} ${rota.navegavel} termina em /acesso-negado`, async ({ page }) => {
          await page.goto(rota.navegavel);
          await expect(page).toHaveURL(/\/acesso-negado/, { timeout: 30000 });
          await expect(page.getByText('Permissão insuficiente')).toBeVisible();
          await expect(page).not.toHaveURL(
            new RegExp(`${rota.navegavel.replace(/[/:]/g, '\\$&')}$`)
          );
        });
      }

      test('/dashboard continua abrindo', async ({ page }) => {
        await page.goto('/dashboard');
        await expect(page).toHaveURL(/\/dashboard/);
        await expect(page).not.toHaveURL(/\/acesso-negado/);
      });
    });
  }

  test('a mesma conta abre rota de admin quando o papel forjado é admin', async ({ page }) => {
    await entrar(page);
    await forjarPapel(page, 'admin');
    const rotaDeAdmin = rotas.find((r) => r.minRole === 'admin');
    expect(rotaDeAdmin, 'nenhuma rota com minRole="admin" em src/App.tsx').toBeTruthy();
    await page.goto(rotaDeAdmin!.navegavel);
    await expect(page).not.toHaveURL(/\/acesso-negado/, { timeout: 30000 });
  });
});
