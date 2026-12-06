// tests/priority.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { lacuna, estatisticasTopico, ranquear } from '../pwa/src/js/priority.js';

test('lacuna pela autoavaliação abaixo de 20 respostas', () => {
  assert.equal(lacuna({ auto: 0, respondidas: 5, erros: 0 }), 1);
  assert.equal(lacuna({ auto: 3, respondidas: 0, erros: 0 }), 0);
  assert.ok(Math.abs(lacuna({ auto: null, respondidas: 0, erros: 0 }) - 2 / 3) < 1e-9);
});
test('com 20 respostas o desempenho predomina', () => {
  // autoavaliação 3 (base 0), mas 50% de erro → 0,8 × 0,5 = 0,4
  assert.ok(Math.abs(lacuna({ auto: 3, respondidas: 20, erros: 10 }) - 0.4) < 1e-9);
});
test('estatisticasTopico ignora brancos e outros tópicos', () => {
  const r = [{ topico: 'A', correta: true }, { topico: 'A', correta: false }, { topico: 'A', correta: null }, { topico: 'B', correta: false }];
  assert.deepEqual(estatisticasTopico(r, 'A'), { respondidas: 2, erros: 1 });
});
test('ranquear ordena por prioridade e desempata por id', () => {
  const concurso = { disciplinas: [{ codigo: 'X', peso: 3 }, { codigo: 'Y', peso: 1 }] };
  const programa = { topicos: [
    { id: 'Y-01', disciplina: 'Y', peso: 1, incidencia: 1 },
    { id: 'X-02', disciplina: 'X', peso: 1, incidencia: 0.5 },
    { id: 'X-01', disciplina: 'X', peso: 1, incidencia: 0.5 }
  ] };
  const estado = { diag: { 'Y-01': { auto: 0 }, 'X-01': { auto: 0 }, 'X-02': { auto: 0 } }, respostas: [] };
  const r = ranquear(programa, concurso, estado);
  assert.deepEqual(r.map(x => x.id), ['X-01', 'X-02', 'Y-01']);
  assert.equal(r[0].prioridade, 1.5);
});
