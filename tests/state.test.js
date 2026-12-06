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
