// tests/content.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { urlPermitida, validarPrograma, validarQuestoes } from '../pwa/src/js/content.js';

const concurso = {
  formato_objetiva: { tipo_item: 'CE' },
  disciplinas: [{ codigo: 'LGPD', peso: 3 }],
  dominios_fonte_permitidos: [{ host: 'www.planalto.gov.br', prefixo: '/' }, { host: 'www.gov.br', prefixo: '/anpd/' }]
};
const URL_LGPD = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm';
const programa = { versao: 't', topicos: [{ id: 'LGPD-02', disciplina: 'LGPD', texto: 'Bases legais', peso: 1, incidencia: 0.9, leitura: [{ norma: 'lgpd', de: '7', ate: '10' }], origem: 'pre_edital', normas: [{ diploma: 'Lei nº 13.709/2018', dispositivos: 'arts. 7º a 10', url: URL_LGPD }] }] };
const q = () => ({ id: 'LGPD-0001', tipo: 'CE', topico: 'LGPD-02', enunciado: 'x', gabarito: 'C', explicacao: 'y',
  fundamento: { diploma: 'Lei nº 13.709/2018', dispositivo: 'art. 7º, I', url: URL_LGPD }, origem: 'autoral', situacao: 'pendente', versao: 1 });

test('urlPermitida exige https, host e prefixo', () => {
  assert.equal(urlPermitida(URL_LGPD, concurso.dominios_fonte_permitidos), true);
  assert.equal(urlPermitida('https://www.gov.br/anpd/pt-br/x', concurso.dominios_fonte_permitidos), true);
  assert.equal(urlPermitida('https://www.gov.br/mgi/x', concurso.dominios_fonte_permitidos), false);
  assert.equal(urlPermitida('http://www.planalto.gov.br/x', concurso.dominios_fonte_permitidos), false);
  assert.equal(urlPermitida('https://www.planalto.gov.br.evil.com/x', concurso.dominios_fonte_permitidos), false);
  assert.equal(urlPermitida('lixo', concurso.dominios_fonte_permitidos), false);
});
const leituras = [{ id: 'lgpd', artigos: ['7', '8', '9', '10'].map(art => ({ art, palavras: 100 })) }];
test('programa válido passa e inválido acusa', () => {
  assert.deepEqual(validarPrograma(programa, concurso, leituras), []);
  const p = structuredClone(programa); p.topicos.push({ ...p.topicos[0] }); p.topicos[0].disciplina = 'XX'; p.topicos[0].incidencia = 2;
  const e = validarPrograma(p, concurso, leituras);
  assert.ok(e.some(x => x.includes('duplicado')));
  assert.ok(e.some(x => x.includes('disciplina')));
  assert.ok(e.some(x => x.includes('incidencia')));
});
test('questão válida passa', () => {
  assert.deepEqual(validarQuestoes([q()], programa, concurso), []);
});
test('questão sem fundamento, com gabarito ou tópico inválido é rejeitada', () => {
  const a = q(); delete a.fundamento;
  const b = q(); b.id = 'LGPD-0002'; b.gabarito = 'A';
  const c = q(); c.id = 'LGPD-0003'; c.topico = 'NADA-01';
  const d = q(); d.id = 'LGPD-0004'; d.fundamento.url = 'https://www.jusbrasil.com.br/x';
  const e = validarQuestoes([a, b, c, d, q()], programa, concurso);
  assert.ok(e.some(x => x.includes('LGPD-0001') && x.includes('fundamento')));
  assert.ok(e.some(x => x.includes('LGPD-0002') && x.includes('gabarito')));
  assert.ok(e.some(x => x.includes('LGPD-0003') && x.includes('tópico')));
  assert.ok(e.some(x => x.includes('LGPD-0004') && x.includes('url')));
  assert.ok(e.some(x => x.includes('duplicad')));
});
