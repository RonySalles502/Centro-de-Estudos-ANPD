import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rotuloArtigo, expandirUnidades, minutosTopico } from '../pwa/src/js/leitura.js';
import { validarLeituras, validarPrograma } from '../pwa/src/js/content.js';

const ler = f => JSON.parse(readFileSync(new URL(`../pwa/src/${f}`, import.meta.url), 'utf8'));

test('rótulos de artigos', () => {
  assert.equal(rotuloArtigo('7'), 'art. 7º');
  assert.equal(rotuloArtigo('10'), 'art. 10');
  assert.equal(rotuloArtigo('55-A'), 'art. 55-A');
  assert.equal(rotuloArtigo('9-A'), 'art. 9º-A');
  assert.equal(rotuloArtigo('R5'), 'art. 5º do Regulamento');
  assert.equal(rotuloArtigo('integral'), 'texto integral');
});
test('expansão por faixa, com link por âncora e minutos pelo ritmo', () => {
  const leituras = [{ id: 'lgpd', sigla: 'LGPD', url: 'https://x/l.htm', artigos: [{ art: '1', palavras: 70, ancora: 'art1' }, { art: '2', palavras: 35 }, { art: '3', palavras: 10 }] }];
  const programa = { topicos: [{ id: 'T', leitura: [{ norma: 'lgpd', de: '1', ate: '2' }] }] };
  const m = expandirUnidades(programa, leituras, 35);
  assert.deepEqual(m.get('T').map(u => [u.id, u.rotulo, u.minutos, u.url]), [['lgpd:1', 'art. 1º', 2, 'https://x/l.htm#art1'], ['lgpd:2', 'art. 2º', 1, 'https://x/l.htm']]);
  assert.equal(minutosTopico(m, 'T'), 3);
});
test('dados do repositório: leituras válidas e todos os tópicos com leitura sem sobreposição', () => {
  const concurso = ler('concurso.json'), leituras = ler('leituras.json'), programa = ler('program.json');
  assert.deepEqual(validarLeituras(leituras, concurso), []);
  assert.deepEqual(validarPrograma(programa, concurso, leituras), []);
  const m = expandirUnidades(programa, leituras, concurso.ritmo.palavras_por_minuto);
  for (const t of programa.topicos) assert.ok(m.get(t.id).length > 0, t.id);
});
test('validação acusa faixa inválida e unidade repetida entre tópicos', () => {
  const concurso = ler('concurso.json'), leituras = ler('leituras.json'), programa = ler('program.json');
  const p = structuredClone(programa);
  p.topicos[1].leitura = [{ norma: 'lgpd', de: '6', ate: '1' }];
  p.topicos[2].leitura = [{ norma: 'lgpd', de: '7', ate: '11' }];
  const e = validarPrograma(p, concurso, leituras);
  assert.ok(e.some(x => x.includes('faixa de leitura inválida')));
  assert.ok(e.some(x => x.includes('já pertence a outro tópico')));
});
