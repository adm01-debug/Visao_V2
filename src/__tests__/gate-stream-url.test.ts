import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const GATE = join(process.cwd(), 'scripts/check-no-plain-rtsp.mjs');

/** Monta um repo minimo com o gate copiado e devolve o resultado da execucao. */
function rodarGate(arquivos: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-'));
  try {
    mkdirSync(join(dir, 'scripts'), { recursive: true });
    mkdirSync(join(dir, 'supabase', 'functions'), { recursive: true });
    writeFileSync(join(dir, 'scripts', 'gate.mjs'), readFileSync(GATE));
    for (const [rel, conteudo] of Object.entries(arquivos)) {
      const full = join(dir, rel);
      mkdirSync(join(full, '..'), { recursive: true });
      writeFileSync(full, conteudo);
    }
    try {
      execFileSync(process.execPath, [join(dir, 'scripts', 'gate.mjs')], {
        cwd: dir,
        encoding: 'utf8',
        stdio: 'pipe',
      });
      return 0;
    } catch (err) {
      return (err as { status?: number }).status ?? 1;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('check-no-plain-rtsp', () => {
  it('barra leitura de cameras.stream_url em tela do browser', () => {
    expect(
      rodarGate({
        'src/tela.tsx': 'export const u = (c: { stream_url: string }) => c.stream_url;\n',
      })
    ).toBe(1);
  });

  it('libera comentario que apenas documenta o cofre', () => {
    expect(
      rodarGate({
        'src/tela.tsx': '// a url fica no cofre, ver cameras.stream_url\nexport const a = 1;\n',
      })
    ).toBe(0);
  });

  it('libera comentario indentado e com CRLF do checkout Windows', () => {
    expect(
      rodarGate({
        'src/tela.tsx':
          'export const a = 1;\r\nfunction f() {\r\n      // grava em `cameras.stream_url` apenas a URL sanitizada\r\n      return 1;\r\n}\r\n',
      })
    ).toBe(0);
  });

  it('passa no repositorio atual, sem stream_url cru em tela nem em worker', () => {
    const rodar = () => {
      try {
        execFileSync(process.execPath, [GATE], { encoding: 'utf8', stdio: 'pipe' });
        return 0;
      } catch (err) {
        return (err as { status?: number }).status ?? 1;
      }
    };
    expect(rodar()).toBe(0);
  });
});
