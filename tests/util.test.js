// tests/util.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, diasEntre, diaSemana, inicioSemana, ehFimDeSemana, hojeLocal } from '../pwa/src/js/util.js';

test('addDays atravessa meses e anos', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
});
test('diasEntre conta dias corridos', () => {
  assert.equal(diasEntre('2026-12-06', '2027-04-18'), 133);
});
test('diaSemana e fim de semana', () => {
  assert.equal(diaSemana('2026-12-05'), 6);
  assert.equal(ehFimDeSemana('2026-12-06'), true);
  assert.equal(ehFimDeSemana('2026-12-07'), false);
});
test('inicioSemana retorna a segunda-feira', () => {
  assert.equal(inicioSemana('2026-12-06'), '2026-11-30');
  assert.equal(inicioSemana('2026-12-07'), '2026-12-07');
});
test('hojeLocal usa a data civil local', () => {
  assert.equal(hojeLocal(new Date(2026, 11, 5, 23, 50)), '2026-12-05');
});
