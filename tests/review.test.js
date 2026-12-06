import test from 'node:test';
import assert from 'node:assert/strict';
import { revisoesVencidas } from '../pwa/src/js/review.js';

test('cada dia de leitura gera revisões de 1, 7 e 30 dias do conjunto lido', () => {
  const lidos = { 'lgpd:7': '2026-12-06', 'lgpd:8': '2026-12-06' };
  assert.deepEqual(revisoesVencidas(lidos, {}, '2026-12-06'), []);
  const r = revisoesVencidas(lidos, {}, '2026-12-13');
  assert.deepEqual(r.map(x => [x.ordem, x.dataDevida]), [[0, '2026-12-07'], [1, '2026-12-13']]);
  assert.deepEqual(r[0].unidades, ['lgpd:7', 'lgpd:8']);
});
test('revisão feita não reaparece e a ordem é estável', () => {
  const lidos = { 'a:1': '2026-12-01', 'b:1': '2026-12-02' };
  const r = revisoesVencidas(lidos, { '2026-12-01': [0] }, '2026-12-03');
  assert.deepEqual(r.map(x => [x.dataRef, x.ordem]), [['2026-12-02', 0]]);
});
test('sem leitura não há revisão', () => {
  assert.deepEqual(revisoesVencidas({}, {}, '2027-01-01'), []);
});
