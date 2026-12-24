import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { flagsDoChrome } from './run-lighthouse.mjs';

describe('run-lighthouse', () => {
  it('roda o Chrome sem janela e sem sandbox', () => {
    const flags = flagsDoChrome().split(',');

    assert.ok(flags.includes('--headless=new'));
    assert.ok(flags.includes('--no-sandbox'));
  });

  it('entrega as flags em um argumento só separado por vírgula', () => {
    assert.ok(!flagsDoChrome().includes(' '));
  });
});
