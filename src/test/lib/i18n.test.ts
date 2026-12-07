import { describe, expect, it } from 'vitest';
import i18n, { resources } from '@/i18n';
import { SUPPORTED_LANGUAGES } from '@/constants/app';

/** Achata um bundle aninhado em `chave.aninhada` para comparar entre idiomas. */
function achatar(objeto: Record<string, unknown>, prefixo = ''): string[] {
  return Object.entries(objeto).flatMap(([chave, valor]) => {
    const caminho = prefixo === '' ? chave : `${prefixo}.${chave}`;
    if (valor !== null && typeof valor === 'object') {
      return achatar(valor as Record<string, unknown>, caminho);
    }
    return [caminho];
  });
}

const IDIOMAS = Object.keys(resources) as (keyof typeof resources)[];

describe('i18n', () => {
  it('nao anuncia idioma sem bundle de traducao (N-226)', () => {
    for (const idioma of SUPPORTED_LANGUAGES) {
      expect(IDIOMAS).toContain(idioma);
    }
    expect([...SUPPORTED_LANGUAGES].sort()).toEqual([...IDIOMAS].sort());
  });

  it('nao anuncia es-ES, que nao tem arquivo em locales', () => {
    expect(SUPPORTED_LANGUAGES).not.toContain('es-ES');
  });

  it('i18next aceita exatamente os idiomas suportados', () => {
    const aceitos = i18n.options.supportedLngs ?? [];
    for (const idioma of SUPPORTED_LANGUAGES) {
      expect(aceitos).toContain(idioma);
    }
    expect(aceitos).not.toContain('es-ES');
  });

  it('todo idioma tem as mesmas chaves do pt-BR', () => {
    const referencia = achatar(resources['pt-BR'].translation as Record<string, unknown>).sort();
    expect(referencia.length).toBeGreaterThan(0);
    for (const idioma of IDIOMAS) {
      const chaves = achatar(resources[idioma].translation as Record<string, unknown>).sort();
      expect(chaves, `chaves de ${idioma}`).toEqual(referencia);
    }
  });
});
