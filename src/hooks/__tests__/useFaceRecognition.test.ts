/**
 * Guarda de regressão: o hook já apontou para `known_faces` / `face_detections`,
 * tabelas que nunca existiram em produção — todas as consultas davam erro e o
 * `as never` escondia o problema do TypeScript. As tabelas reais são
 * `registered_persons`, `recognition_logs` e o bucket `person-photos`.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const fonte = readFileSync(resolve(__dirname, '../useFaceRecognition.ts'), 'utf8');

describe('useFaceRecognition usa as tabelas reais', () => {
  it('não referencia mais as tabelas inexistentes', () => {
    expect(fonte).not.toMatch(/from\('known_faces'/);
    expect(fonte).not.toMatch(/from\('face_detections'/);
  });

  it('consulta registered_persons e recognition_logs', () => {
    expect(fonte).toMatch(/from\('registered_persons'\)/);
    expect(fonte).toMatch(/from\('recognition_logs'\)/);
  });

  it('usa o bucket person-photos no upload da foto', () => {
    expect(fonte).toMatch(/storage\s*\.from\('person-photos'\)/);
    expect(fonte).not.toMatch(/storage\s*\.from\('faces'/);
  });
});
