// tests/config.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarConcurso, namespaces } from '../pwa/src/js/config.js';

const base = () => JSON.parse(readFileSync(new URL('../pwa/src/concurso.json', import.meta.url), 'utf8'));

test('concurso.json do repositório é válido', () => {
  assert.deepEqual(validarConcurso(base()), []);
});
test('rejeita instância inválida ou com dpern', () => {
  const c = base(); c.instancia = 'dpern2';
  assert.ok(validarConcurso(c).some(e => e.includes('instancia')));
  c.instancia = 'A B'; assert.ok(validarConcurso(c).length > 0);
});
test('rejeita tipo de item, pesos e datas inválidos', () => {
  const c = base();
  c.formato_objetiva.tipo_item = 'XX'; c.disciplinas[0].peso = 0; c.data_prova = '18/04/2027';
  const erros = validarConcurso(c);
  assert.ok(erros.some(e => e.includes('tipo_item')));
  assert.ok(erros.some(e => e.includes('peso')));
  assert.ok(erros.some(e => e.includes('data_prova')));
});
test('rejeita disciplina duplicada', () => {
  const c = base(); c.disciplinas.push({ ...c.disciplinas[0] });
  assert.ok(validarConcurso(c).some(e => e.includes('duplicad')));
});
test('namespaces derivam da instância e não colidem com a DPE', () => {
  const ns = namespaces('anpd');
  assert.deepEqual(ns, { idb: 'anpd_local', prefixoCache: 'anpd-', backupFormato: 'centro-estudos-anpd-backup' });
  for (const v of Object.values(ns)) assert.ok(!/dpern/i.test(v));
});
