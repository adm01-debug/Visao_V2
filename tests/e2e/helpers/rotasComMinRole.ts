/**
 * VISÃO — Descoberta automática das rotas que exigem papel
 *
 * Faz parsing estático de `src/routes/*.tsx` (onde as `<Route>` realmente vivem;
 * `src/App.tsx` só as agrega) e devolve,
 * para cada `<ProtectedRoute minRole="X">`, o `path` da `<Route>` que o envolve
 * e o componente da página (quando nomeado). Assim a lista de rotas testadas no
 * E2E não vira cópia à mão: rota nova com `minRole` entra no teste sozinha, e
 * rota removida sai.
 *
 * Limitações (intencionais):
 *   - Só paths estáticos; `/nvrs/:id` é exercitado com um id fictício.
 *   - O componente é lido pelo primeiro `XxxPage`/`LazyPages.Xxx` que aparece
 *     depois do `minRole`; páginas sem nome reconhecível ficam sem `componente`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type PapelDeAcesso = 'admin' | 'manager' | 'operator' | 'viewer';

export interface RotaComMinRole {
  /** Path como aparece no App.tsx (pode conter `:id`). */
  path: string;
  /** Caminho navegável — parâmetros trocados por valor fictício. */
  navegavel: string;
  minRole: PapelDeAcesso;
  /** Página renderizada, quando identificável. */
  componente: string | null;
}

const ROTAS_DIR = join(process.cwd(), 'src', 'routes');

/** Remove comentários para não capturar rota desativada. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

export function getRotasComMinRole(): readonly RotaComMinRole[] {
  if (!existsSync(ROTAS_DIR)) {
    throw new Error(
      `Pasta de rotas não encontrada em ${ROTAS_DIR} — rode o teste na raiz do repositório.`
    );
  }
  const arquivos = readdirSync(ROTAS_DIR)
    .filter((nome) => nome.endsWith('.tsx'))
    .sort()
    .map((nome) => join(ROTAS_DIR, nome));
  const rotas: RotaComMinRole[] = [];

  for (const arquivo of arquivos) {
    const linhas = stripComments(readFileSync(arquivo, 'utf8')).split('\n');

    linhas.forEach((linha, indice) => {
      const papel = /minRole="(admin|manager|operator|viewer)"/.exec(linha);
      if (!papel) return;

      let path: string | null = null;
      for (let anterior = indice - 1; anterior >= 0 && anterior >= indice - 8; anterior--) {
        const achado = /path="([^"]+)"/.exec(linhas[anterior]);
        if (achado) {
          path = achado[1];
          break;
        }
      }
      if (!path) return;

      // Rota condicionada a modo dev nao existe no build de producao (N-167).
      // `/coverage` e montada com `{CoveragePage && (<Route ...` e
      // `CoveragePage` nasce `null` fora do dev — exigir o redirect para
      // /acesso-negado nela reprovava o RBAC (E044) com timeout.
      let emBlocoDev = false;
      for (let anterior = Math.max(0, indice - 12); anterior < indice && !emBlocoDev; anterior++) {
        emBlocoDev = /(?:[A-Z_]*DEV[A-Z_]*|[A-Z]\w*)\s*&&\s*\(\s*$/.test(linhas[anterior]);
      }
      if (emBlocoDev) return; // sai só desta iteração, não do arquivo

      let componente: string | null = null;
      for (
        let posterior = indice + 1;
        posterior < linhas.length && posterior <= indice + 8;
        posterior++
      ) {
        const achado = /<([A-Z][A-Za-z0-9_]*)|LazyPages\.([A-Z][A-Za-z0-9_]*)/.exec(
          linhas[posterior]
        );
        if (
          achado &&
          !/^(ProtectedRoute|ProtectedLayoutRoute|Navigate)$/.test(achado[1] ?? achado[2])
        ) {
          componente = achado[1] ?? achado[2];
          break;
        }
      }

      rotas.push({
        path,
        navegavel: path.replace(/:[A-Za-z0-9_]+/g, '1'),
        minRole: papel[1] as PapelDeAcesso,
        componente,
      });
    });
  }

  if (rotas.length === 0) {
    throw new Error(
      'Nenhuma rota com minRole encontrada em src/routes — o parsing quebrou e o teste passaria vazio.'
    );
  }
  return rotas;
}
