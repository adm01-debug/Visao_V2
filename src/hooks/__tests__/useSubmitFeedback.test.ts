import { describe, expect, it } from 'vitest';
import {
  limitarMensagem,
  mensagemValida,
  normalizarAvaliacao,
  FEEDBACK_MAX_LENGTH,
} from '@/hooks/useSubmitFeedback';

describe('useSubmitFeedback (regras puras)', () => {
  it('limita a mensagem ao maximo', () => {
    const longa = 'x'.repeat(FEEDBACK_MAX_LENGTH + 50);
    expect(limitarMensagem(longa)).toHaveLength(FEEDBACK_MAX_LENGTH);
  });

  it('exige texto que nao seja apenas espaco', () => {
    expect(mensagemValida('   ')).toBe(false);
    expect(mensagemValida('ok')).toBe(true);
  });

  it('so aceita avaliacao 1 ou -1', () => {
    expect(normalizarAvaliacao(1)).toBe(1);
    expect(normalizarAvaliacao(-1)).toBe(-1);
    expect(normalizarAvaliacao(0)).toBeUndefined();
    expect(normalizarAvaliacao(null)).toBeUndefined();
  });
});
