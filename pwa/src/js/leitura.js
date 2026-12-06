// Unidades de leitura: cada artigo (ou dispositivo) de uma norma, com tamanho e link oficial.

export function rotuloArtigo(art) {
  if (art === 'integral') return 'texto integral';
  const reg = art.startsWith('R');
  const base = reg ? art.slice(1) : art;
  const m = base.match(/^(\d+)(-[A-Z])?$/);
  let r = `art. ${base}`;
  if (m) { const n = Number(m[1]); r = `art. ${n}${n < 10 ? 'º' : ''}${m[2] || ''}`; }
  return reg ? `${r} do Regulamento` : r;
}

export function indiceNormas(leituras) {
  return new Map(leituras.map(n => [n.id, n]));
}

// Devolve Map topicoId -> unidades, na ordem de leitura.
export function expandirUnidades(programa, leituras, ritmoPalavrasMin) {
  const normas = indiceNormas(leituras);
  const mapa = new Map();
  for (const t of programa.topicos) {
    const unidades = [];
    for (const faixa of t.leitura || []) {
      const n = normas.get(faixa.norma);
      if (!n) continue;
      const i = n.artigos.findIndex(a => a.art === faixa.de);
      const j = n.artigos.findIndex(a => a.art === faixa.ate);
      if (i < 0 || j < i) continue;
      for (const a of n.artigos.slice(i, j + 1)) {
        unidades.push({
          id: `${n.id}:${a.art}`, topico: t.id, norma: n.id, sigla: n.sigla,
          rotulo: a.rotulo || rotuloArtigo(a.art), palavras: a.palavras,
          minutos: a.palavras / ritmoPalavrasMin,
          url: a.ancora ? `${n.url}#${a.ancora}` : n.url, estimado: !!a.estimado,
          texto: a.texto || null, capturado: n.capturado_em || null, diploma: n.diploma
        });
      }
    }
    mapa.set(t.id, unidades);
  }
  return mapa;
}

export function indiceUnidades(unidadesPorTopico) {
  const m = new Map();
  for (const lista of unidadesPorTopico.values()) for (const u of lista) m.set(u.id, u);
  return m;
}

export const minutosTopico = (unidadesPorTopico, id) => (unidadesPorTopico.get(id) || []).reduce((s, u) => s + u.minutos, 0);
