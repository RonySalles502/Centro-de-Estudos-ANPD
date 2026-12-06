// tests/scoring.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { corrigir, placar } from '../pwa/src/js/scoring.js';

const P = { acerto: 1, erro: -1, branco: 0 };
test('corrigir', () => {
  assert.equal(corrigir({ gabarito: 'C' }, 'C'), true);
  assert.equal(corrigir({ gabarito: 'C' }, 'E'), false);
  assert.equal(corrigir({ gabarito: 'E' }, 'B'), null);
  assert.throws(() => corrigir({ gabarito: 'C' }, 'X'));
});
test('placar: um erro anula um acerto', () => {
  const itens = [{ correta: true }, { correta: true }, { correta: false }, { correta: null }];
  assert.deepEqual(placar(itens, P), { acertos: 2, erros: 1, brancos: 1, liquido: 1 });
});
test('placar vazio', () => {
  assert.deepEqual(placar([], P), { acertos: 0, erros: 0, brancos: 0, liquido: 0 });
});
