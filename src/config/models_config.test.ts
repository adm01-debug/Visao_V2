import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODEL_CONFIG, getModelUrl, MODELOS_LOCAIS } from './models_config';

/**
 * Lê o manifesto de pesos e devolve os arquivos de shard que ele cita.
 * O formato do face-api é uma lista na raiz: [{ paths, weights }, ...].
 */
function shardsDoManifesto(dir: string, manifesto: string): string[] {
  const json = JSON.parse(readFileSync(join(dir, manifesto), 'utf8')) as {
    paths: string[];
  }[];
  return json.flatMap((grupo) => grupo.paths);
}

describe('models_config', () => {
  it('usa os modelos do próprio site (fonte "local")', () => {
    expect(MODEL_CONFIG.source).toBe('local');
  });

  it('getModelUrl retorna a URL da fonte ativa', () => {
    expect(getModelUrl()).toBe(MODEL_CONFIG.urls[MODEL_CONFIG.source]);
    expect(getModelUrl()).toBe('/models');
  });

  it('URL da CDN continua registrada como caminho de volta', () => {
    expect(MODEL_CONFIG.urls.cdn).toBe(
      'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights'
    );
  });
});

describe('public/models — os 3 modelos usados existem de verdade', () => {
  const dir = join(process.cwd(), 'public', 'models');

  for (const modelo of MODELOS_LOCAIS) {
    it(`${modelo}: manifesto e todos os shards citados estão em public/models`, () => {
      const manifesto = `${modelo}-weights_manifest.json`;
      expect(existsSync(join(dir, manifesto)), `${manifesto} ausente`).toBe(true);

      for (const shard of shardsDoManifesto(dir, manifesto)) {
        expect(existsSync(join(dir, shard)), `${shard} citado pelo manifesto e ausente`).toBe(true);
      }
    });
  }
});
