// tests/state.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { novoEstado, validarEstado, SCHEMA } from '../pwa/src/js/state.js';

test('novoEstado tem a forma esperada', () => {
  const s = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  assert.equal(s.schema, SCHEMA);
  assert.equal(s.instancia, 'anpd');
  assert.deepEqual(s.respostas, []);
});
test('validarEstado recusa outra instância, esquema futuro e respostas malformadas', () => {
  const s = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  assert.throws(() => validarEstado({ ...s, instancia: 'outra' }, 'anpd'), /instância/);
  assert.throws(() => validarEstado({ ...s, schema: SCHEMA + 1 }, 'anpd'), /mais nova/);
  assert.throws(() => validarEstado({ ...s, respostas: [{ qid: 1 }] }, 'anpd'), /resposta/);
});
test('validarEstado completa campos ausentes', () => {
  const { incluidosManualmente, ...parcial } = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  assert.deepEqual(validarEstado(parcial, 'anpd').incluidosManualmente, []);
});

test('migra o esquema 1 preservando diagnóstico e respostas', () => {
  const v1 = { schema: 1, instancia: 'anpd', criado: '2026-12-05T00:00:00.000Z', diag: { 'LGPD-01': { auto: 2 } }, respostas: [], conferencia: {},
    estudo: { 'LGPD-01': { teoria: ['2026-12-05'] } }, revisoesFeitas: { 'LGPD-01': [0] }, incluidosManualmente: [], plano: { semana: 'x' }, execucao: {}, ui: { tema: 'light', aba: 'painel' } };
  const s = validarEstado(v1, 'anpd');
  assert.equal(s.schema, 2);
  assert.deepEqual(s.diag, v1.diag);
  assert.deepEqual(s.lidos, {});
  assert.deepEqual(s.revisoesFeitas, {});
  assert.equal(s.plano, null);
  assert.ok(!('estudo' in s));
});
test('rejeita registro de leitura malformado', () => {
  const s = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  assert.throws(() => validarEstado({ ...s, lidos: { 'lgpd:1': 'ontem' } }, 'anpd'), /leitura/);
});
test('grifos e anotações válidos passam; malformados são recusados', () => {
  const s = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  const ok = { ...s, marcas: { 'lgpd:7': [{ p: 1, ini: 0, fim: 4, cor: 'conceito', h: 'abc' }] }, notas: { 'lgpd:7': { texto: 'ver art. 11', duvida: true, em: 'x' } } };
  assert.deepEqual(validarEstado(ok, 'anpd').marcas, ok.marcas);
  assert.throws(() => validarEstado({ ...s, marcas: { x: [{ p: 0, ini: 3, fim: 1, cor: 'conceito', h: 'a' }] } }, 'anpd'), /grifo/);
  assert.throws(() => validarEstado({ ...s, notas: { x: { texto: 1, duvida: false } } }, 'anpd'), /anotação/);
});
