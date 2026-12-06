import test from 'node:test';
import assert from 'node:assert/strict';
import { hashTexto, adicionarMarca, removerMarcas, segmentar } from '../pwa/src/js/marcas.js';

const T = 'I - mediante o fornecimento de consentimento pelo titular;';
const h = hashTexto(T);

test('segmentar sem grifos devolve o texto inteiro', () => {
  assert.deepEqual(segmentar(T, []).segmentos, [{ texto: T, cor: null }]);
});
test('segmentar aplica grifos em ordem', () => {
  const m = [{ p: 0, ini: 31, fim: 44, cor: 'conceito', h }, { p: 0, ini: 0, fim: 3, cor: 'pegadinha', h }];
  const s = segmentar(T, m).segmentos;
  assert.deepEqual(s.map(x => [x.texto, x.cor]), [['I -', 'pegadinha'], [' mediante o fornecimento de ', null], ['consentimento', 'conceito'], [' pelo titular;', null]]);
});
test('grifo de texto alterado vira desatualizado e não é aplicado', () => {
  const r = segmentar(T + ' (alterado)', [{ p: 0, ini: 0, fim: 3, cor: 'conceito', h }]);
  assert.equal(r.desatualizadas.length, 1);
  assert.equal(r.segmentos.length, 1);
});
test('novo grifo substitui sobrepostos do mesmo dispositivo e preserva os demais', () => {
  let l = adicionarMarca([], { p: 0, ini: 0, fim: 10, cor: 'conceito', h });
  l = adicionarMarca(l, { p: 1, ini: 0, fim: 10, cor: 'prazo', h: 'x' });
  l = adicionarMarca(l, { p: 0, ini: 5, fim: 20, cor: 'pegadinha', h });
  assert.deepEqual(l.map(m => [m.p, m.ini, m.cor]), [[0, 5, 'pegadinha'], [1, 0, 'prazo']]);
  assert.throws(() => adicionarMarca(l, { p: 0, ini: 3, fim: 3, cor: 'conceito', h }));
  assert.throws(() => adicionarMarca(l, { p: 0, ini: 0, fim: 3, cor: 'roxo', h }));
});
test('remover grifos sobrepostos ao trecho', () => {
  const l = [{ p: 0, ini: 0, fim: 5 }, { p: 0, ini: 10, fim: 15 }, { p: 1, ini: 0, fim: 5 }];
  assert.deepEqual(removerMarcas(l, 0, 3, 11).map(m => [m.p, m.ini]), [[1, 0]]);
});
