// tests/planner.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCOS_F0, fase, triagem, gerarSemana } from '../pwa/src/js/planner.js';

const concurso = { oficial: false, data_prova: '2027-04-18', capacidade: { min_semana_nominal: 840 }, disciplinas: [{ codigo: 'X', peso: 1 }] };
const topico = (id, inc) => ({ id, disciplina: 'X', peso: 1, incidencia: inc, minutos_teoria: 100 });
const vazio = () => ({ diag: {}, respostas: [], estudo: {}, revisoesFeitas: {}, incluidosManualmente: [] });

test('blocos F0 cabem na capacidade nominal', () => {
  const soma = l => l.reduce((s, b) => s + b.min, 0);
  assert.ok(soma(BLOCOS_F0.util) * 5 + soma(BLOCOS_F0.fimSemana) * 2 <= 840);
});
test('fase é F0 antes do edital', () => {
  assert.equal(fase(concurso), 'F0');
  assert.equal(fase({ ...concurso, oficial: true }), 'F1');
});
test('triagem corta explicitamente o que excede a capacidade de teoria', () => {
  // de 2027-02-22 até 2027-03-07 (prova − 42) = 13 dias → 1 semana inteira → 200 min de teoria → 2 tópicos
  const programa = { topicos: [topico('X-01', 1), topico('X-02', 0.9), topico('X-03', 0.5)] };
  const ranking = [{ id: 'X-01', prioridade: 0.6 }, { id: 'X-02', prioridade: 0.5 }, { id: 'X-03', prioridade: 0.3 }];
  const r = triagem({ ranking, programa, estado: vazio(), semanaInicio: '2027-02-22', dataProva: '2027-04-18' });
  assert.deepEqual(r.fila, ['X-01', 'X-02']);
  assert.deepEqual(r.foraDoPlano.map(x => x.id), ['X-03']);
  assert.match(r.foraDoPlano[0].motivo, /capacidade/);
});
test('inclusão manual entra na frente e desloca o último da fila', () => {
  const programa = { topicos: [topico('X-01', 1), topico('X-02', 0.9), topico('X-03', 0.5)] };
  const ranking = [{ id: 'X-01', prioridade: 0.6 }, { id: 'X-02', prioridade: 0.5 }, { id: 'X-03', prioridade: 0.3 }];
  const estado = { ...vazio(), incluidosManualmente: ['X-03'] };
  const r = triagem({ ranking, programa, estado, semanaInicio: '2027-02-22', dataProva: '2027-04-18' });
  assert.deepEqual(r.fila, ['X-03', 'X-01']);
  assert.deepEqual(r.foraDoPlano.map(x => x.id), ['X-02']);
});
test('tópico já estudado não ocupa fila nem corte', () => {
  const programa = { topicos: [topico('X-01', 1)] };
  const estado = { ...vazio(), estudo: { 'X-01': { teoria: ['2027-01-01'] } } };
  const r = triagem({ ranking: [{ id: 'X-01', prioridade: 1 }], programa, estado, semanaInicio: '2027-02-22', dataProva: '2027-04-18' });
  assert.deepEqual(r, { fila: [], foraDoPlano: [] });
});
test('gerarSemana distribui blocos por tipo de dia e respeita a ordem da fila', () => {
  const programa = { topicos: [topico('X-01', 1), topico('X-02', 0.9), topico('X-03', 0.8)] };
  const s = gerarSemana({ concurso, programa, estado: vazio(), semanaInicio: '2026-12-07', topicosComQuestoes: new Set(['X-01']) });
  assert.equal(s.blocos.length, 5 * 2 + 2 * 2);
  const teoria = s.blocos.filter(b => b.tipo === 'TEORIA');
  assert.deepEqual(teoria.map(b => [b.data, b.topico]), [['2026-12-12', 'X-01'], ['2026-12-13', 'X-02']]);
  assert.ok(s.blocos.filter(b => b.tipo === 'QUESTOES').every(b => b.topico === 'X-01'));
  assert.ok(s.blocos.filter(b => b.tipo === 'REVISAO').every(b => b.topico === null));
  assert.equal(new Set(s.blocos.map(b => b.id)).size, s.blocos.length);
});
test('gerarSemana insere no máximo uma revisão automática por dia', () => {
  const programa = { topicos: [topico('X-01', 1), topico('X-02', 1)] };
  const estado = { ...vazio(), estudo: { 'X-01': { teoria: ['2026-11-30'] }, 'X-02': { teoria: ['2026-11-30'] } } };
  const s = gerarSemana({ concurso, programa, estado, semanaInicio: '2026-12-07', topicosComQuestoes: new Set() });
  const seg = s.blocos.filter(b => b.data === '2026-12-07' && b.tipo === 'REVISAO');
  assert.equal(seg.length, 1);
  assert.deepEqual(seg[0].revisao, { topico: 'X-01', ordem: 0 });
  const ter = s.blocos.find(b => b.data === '2026-12-08' && b.tipo === 'REVISAO');
  assert.deepEqual(ter.revisao, { topico: 'X-02', ordem: 0 });
});
test('gerarSemana não planeja depois da prova e recusa fase não implementada', () => {
  const programa = { topicos: [topico('X-01', 1)] };
  const s = gerarSemana({ concurso: { ...concurso, data_prova: '2026-12-08' }, programa, estado: vazio(), semanaInicio: '2026-12-07', topicosComQuestoes: new Set() });
  assert.ok(s.blocos.every(b => b.data <= '2026-12-08'));
  assert.throws(() => gerarSemana({ concurso: { ...concurso, oficial: true }, programa, estado: vazio(), semanaInicio: '2026-12-07', topicosComQuestoes: new Set() }), /F1/);
});
