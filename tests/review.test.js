// tests/review.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { revisoesVencidas } from '../pwa/src/js/review.js';

test('gera revisões de 1, 7 e 30 dias a partir da primeira teoria', () => {
  const estado = { estudo: { A: { teoria: ['2026-12-06'] } }, revisoesFeitas: {} };
  assert.deepEqual(revisoesVencidas(estado, '2026-12-06'), []);
  assert.deepEqual(revisoesVencidas(estado, '2026-12-13').map(r => [r.ordem, r.dataDevida]), [[0, '2026-12-07'], [1, '2026-12-13']]);
});
test('revisão feita não reaparece e a ordem é estável', () => {
  const estado = { estudo: { B: { teoria: ['2026-12-01'] }, A: { teoria: ['2026-12-01'] } }, revisoesFeitas: { A: [0] } };
  const r = revisoesVencidas(estado, '2026-12-02');
  assert.deepEqual(r.map(x => x.topico), ['B']);
});
test('tópico sem teoria não gera revisão', () => {
  assert.deepEqual(revisoesVencidas({ estudo: { A: { teoria: [] } }, revisoesFeitas: {} }, '2027-01-01'), []);
});
