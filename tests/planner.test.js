import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCOS_F0, fase, simular, triagem, gerarSemana } from '../pwa/src/js/planner.js';
import { expandirUnidades } from '../pwa/src/js/leitura.js';

const concurso = { oficial: false, data_prova: '2027-04-18', ritmo: { palavras_por_minuto: 10, fatores_revisao: [2, 4, 5], fator_releitura: 2 }, disciplinas: [{ codigo: 'X', peso: 1 }] };
// Ritmo 10 palavras/min: palavras = minutos × 10.
const leituras = [{ id: 'n', sigla: 'N', url: 'https://x/n.htm', artigos: [
  { art: '1', palavras: 400 }, { art: '2', palavras: 500 }, { art: '3', palavras: 300 }, { art: '4', palavras: 200 },
  { art: '5', palavras: 1500 }, { art: '6', palavras: 100 }] }];
const programa = { topicos: [
  { id: 'A', disciplina: 'X', peso: 1, incidencia: 1, leitura: [{ norma: 'n', de: '1', ate: '4' }] },
  { id: 'B', disciplina: 'X', peso: 1, incidencia: 0.5, leitura: [{ norma: 'n', de: '5', ate: '6' }] }] };
const unidades = expandirUnidades(programa, leituras, 10);
const vazio = () => ({ diag: {}, respostas: [], lidos: {}, revisoesFeitas: {}, incluidosManualmente: [] });

test('blocos F0 cabem na capacidade nominal', () => {
  const soma = l => l.reduce((s, b) => s + b.min, 0);
  assert.ok(soma(BLOCOS_F0.util) * 5 + soma(BLOCOS_F0.fimSemana) * 2 <= 840);
});
test('fases por data', () => {
  assert.equal(fase(concurso, '2026-12-07'), 'F0');
  assert.equal(fase(concurso, '2027-03-07'), 'F2');
  assert.equal(fase(concurso, '2027-04-11'), 'F3');
  assert.equal(fase({ ...concurso, oficial: true }, '2026-12-07'), 'F1');
});
test('teoria do fim de semana pega artigos inteiros em ordem até 100 min', () => {
  // começa num sábado: 40 + 50 = 90 min (o art. 3, de 30 min, não cabe)
  const s = simular({ concurso, programa, estado: vazio(), unidadesPorTopico: unidades, inicio: '2026-12-12', ate: '2026-12-12', topicosComQuestoes: new Set() });
  const teoria = s.blocos.find(b => b.tipo === 'TEORIA');
  assert.deepEqual(teoria.unidades, ['n:1', 'n:2']);
  assert.deepEqual(Object.keys(s.lidos).sort(), ['n:1', 'n:2']);
});
test('artigo maior que o bloco entra sozinho', () => {
  const estado = { ...vazio(), lidos: { 'n:1': '2026-01-01', 'n:2': '2026-01-01', 'n:3': '2026-01-01', 'n:4': '2026-01-01' }, revisoesFeitas: { '2026-01-01': [0, 1, 2] } };
  const s = simular({ concurso, programa, estado, unidadesPorTopico: unidades, inicio: '2026-12-12', ate: '2026-12-12', topicosComQuestoes: new Set() });
  assert.deepEqual(s.blocos.find(b => b.tipo === 'TEORIA').unidades, ['n:5']);
});
test('dia útil: revisão vencida primeiro, depois lei seca no tempo que sobra', () => {
  // sábado lê n:1+n:2 (900 palavras); segunda vence a revisão de 1 dia? não: vence em domingo; segunda faz a de 1 dia (900/(10×2)=45 min) e sobra 5 min, onde nada cabe
  const s = simular({ concurso, programa, estado: vazio(), unidadesPorTopico: unidades, inicio: '2026-12-12', ate: '2026-12-14', topicosComQuestoes: new Set() });
  const seg = s.blocos.find(b => b.data === '2026-12-14' && b.tipo === 'REVISAO');
  assert.deepEqual(seg.revisoes.map(r => [r.dataRef, r.ordem]), [['2026-12-12', 0]]);
  assert.equal(Math.round(seg.revisoes[0].min), 45);
  assert.deepEqual(seg.unidades, []);
});
test('dia útil sem revisão vencida avança a lei seca', () => {
  const s = simular({ concurso, programa, estado: vazio(), unidadesPorTopico: unidades, inicio: '2026-12-07', ate: '2026-12-07', topicosComQuestoes: new Set() });
  const seg = s.blocos.find(b => b.tipo === 'REVISAO');
  assert.deepEqual(seg.revisoes, []);
  assert.deepEqual(seg.unidades, ['n:1']);
});
test('triagem: tópico não iniciado fica fora; iniciado e não concluído é parcial', () => {
  const lidos = { 'n:1': 'x', 'n:2': 'x', 'n:3': 'x', 'n:4': 'x' };
  const r = triagem({ programa, unidadesPorTopico: unidades, lidosSimulados: lidos, ranking: [{ id: 'A', prioridade: 1 }, { id: 'B', prioridade: 0.5 }] });
  assert.deepEqual(r.foraDoPlano.map(f => f.id), ['B']);
  const r2 = triagem({ programa, unidadesPorTopico: unidades, lidosSimulados: { 'n:5': 'x' }, ranking: [] });
  assert.deepEqual(r2.parciais, [{ id: 'B', percentual: 50 }]);
});
test('inclusão manual coloca o tópico no início da fila', () => {
  const estado = { ...vazio(), incluidosManualmente: ['B'] };
  const s = simular({ concurso, programa, estado, unidadesPorTopico: unidades, inicio: '2026-12-12', ate: '2026-12-12', topicosComQuestoes: new Set() });
  assert.deepEqual(s.blocos.find(b => b.tipo === 'TEORIA').unidades, ['n:5']);
});
test('gerarSemana: só dias a partir de hoje, ids únicos e recusa fase não implementada', () => {
  const s = gerarSemana({ concurso, programa, estado: vazio(), unidadesPorTopico: unidades, semanaInicio: '2026-11-30', hoje: '2026-12-05', topicosComQuestoes: new Set(['A']) });
  assert.ok(s.blocos.every(b => b.data >= '2026-12-05' && b.data <= '2026-12-06'));
  assert.equal(s.blocos.length, 4);
  assert.ok(s.blocos.filter(b => b.tipo === 'QUESTOES').every(b => b.topico === 'A'));
  assert.equal(new Set(s.blocos.map(b => b.id)).size, s.blocos.length);
  assert.throws(() => gerarSemana({ concurso, programa, estado: vazio(), unidadesPorTopico: unidades, semanaInicio: '2027-03-08', topicosComQuestoes: new Set() }), /F2/);
});

test('esgotada a primeira leitura, a teoria faz segunda leitura por prioridade, mais rápida', () => {
  const cR = { ...concurso, ritmo: { ...concurso.ritmo, fator_releitura: 2 } };
  const todos = Object.fromEntries(['n:1', 'n:2', 'n:3', 'n:4', 'n:5', 'n:6'].map(id => [id, '2026-01-01']));
  const estado = { ...vazio(), lidos: todos, revisoesFeitas: { '2026-01-01': [0, 1, 2] } };
  const s = simular({ concurso: cR, programa, estado, unidadesPorTopico: unidades, inicio: '2026-12-12', ate: '2026-12-12', topicosComQuestoes: new Set() });
  const t = s.blocos.find(b => b.tipo === 'TEORIA');
  // A tem prioridade maior: 40+50+30+20 = 140 min ÷ 2 = 70 min; n:5 (150 ÷ 2 = 75) não cabe nos 30 restantes
  assert.deepEqual(t.unidades, []);
  assert.deepEqual(t.releituras, ['n:1', 'n:2', 'n:3', 'n:4']);
  assert.deepEqual(Object.keys(s.releituras).sort(), ['n:1', 'n:2', 'n:3', 'n:4']);
});
