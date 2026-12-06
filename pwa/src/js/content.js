// pwa/src/js/content.js
const ORIGENS_TOPICO = new Set(['pre_edital', 'edital']);
const SITUACOES = new Set(['pendente', 'conferida', 'contestada']);
const ID_QUESTAO = /^[A-Z]{2,5}-\d{4}$/;

export function urlPermitida(url, dominios) {
  let u;
  try { u = new URL(url); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  return (dominios || []).some(d => u.hostname === d.host && u.pathname.startsWith(d.prefixo));
}

export function validarPrograma(programa, concurso, leituras = []) {
  const e = [];
  const normas = new Map(leituras.map(n => [n.id, n]));
  const usadas = new Set();
  const disciplinas = new Set((concurso.disciplinas || []).map(d => d.codigo));
  const ids = new Set();
  if (!programa || !Array.isArray(programa.topicos) || !programa.topicos.length) return ['programa: tópicos ausentes'];
  for (const t of programa.topicos) {
    const r = t.id || '(sem id)';
    if (ids.has(t.id)) e.push(`${r}: id duplicado`);
    ids.add(t.id);
    if (!disciplinas.has(t.disciplina)) e.push(`${r}: disciplina inexistente`);
    if (!t.texto) e.push(`${r}: texto ausente`);
    if (!(t.peso > 0)) e.push(`${r}: peso inválido`);
    if (!(t.incidencia >= 0 && t.incidencia <= 1)) e.push(`${r}: incidencia fora de 0..1`);
    if (!Array.isArray(t.leitura) || !t.leitura.length) e.push(`${r}: leitura ausente`);
    for (const f of t.leitura || []) {
      const n = normas.get(f.norma);
      if (!n) { e.push(`${r}: norma de leitura inexistente (${f.norma})`); continue; }
      const i = n.artigos.findIndex(a => a.art === f.de), j = n.artigos.findIndex(a => a.art === f.ate);
      if (i < 0 || j < i) { e.push(`${r}: faixa de leitura inválida (${f.norma} ${f.de}–${f.ate})`); continue; }
      for (const a of n.artigos.slice(i, j + 1)) {
        const k = `${n.id}:${a.art}`;
        if (usadas.has(k)) e.push(`${r}: unidade ${k} já pertence a outro tópico`);
        usadas.add(k);
      }
    }
    if (!ORIGENS_TOPICO.has(t.origem)) e.push(`${r}: origem inválida`);
    if (!Array.isArray(t.normas) || !t.normas.length) e.push(`${r}: normas ausentes`);
    for (const n of t.normas || []) {
      if (!n.diploma || !n.dispositivos) e.push(`${r}: norma incompleta`);
      if (!urlPermitida(n.url, concurso.dominios_fonte_permitidos)) e.push(`${r}: url de norma não permitida (${n.url})`);
    }
  }
  return e;
}

export function validarQuestoes(questoes, programa, concurso) {
  const e = [];
  const topicos = new Set(programa.topicos.map(t => t.id));
  const ids = new Set();
  for (const q of questoes) {
    const r = q.id || '(sem id)';
    if (!ID_QUESTAO.test(q.id || '')) e.push(`${r}: id fora do padrão`);
    if (ids.has(q.id)) e.push(`${r}: id duplicado`);
    ids.add(q.id);
    if (q.tipo !== 'CE') e.push(`${r}: tipo não suportado nesta versão`);
    if (q.tipo === 'CE' && !['C', 'E'].includes(q.gabarito)) e.push(`${r}: gabarito inválido`);
    if (!topicos.has(q.topico)) e.push(`${r}: tópico inexistente`);
    if (!q.enunciado || !q.explicacao) e.push(`${r}: enunciado ou explicação ausente`);
    const f = q.fundamento;
    if (!f || !f.diploma || !f.dispositivo) e.push(`${r}: fundamento ausente ou incompleto`);
    else if (!urlPermitida(f.url, concurso.dominios_fonte_permitidos)) e.push(`${r}: url do fundamento não permitida`);
    if (q.origem !== 'autoral') e.push(`${r}: origem inválida para o pacote publicado`);
    if (!SITUACOES.has(q.situacao)) e.push(`${r}: situacao inválida`);
    if (!Number.isInteger(q.versao) || q.versao < 1) e.push(`${r}: versao inválida`);
  }
  return e;
}

export function validarLeituras(leituras, concurso) {
  const e = [];
  const ids = new Set();
  if (!Array.isArray(leituras) || !leituras.length) return ['leituras: lista ausente'];
  for (const n of leituras) {
    const r = n.id || '(sem id)';
    if (ids.has(n.id)) e.push(`${r}: id duplicado`);
    ids.add(n.id);
    if (!n.diploma || !n.sigla) e.push(`${r}: diploma ou sigla ausente`);
    if (!urlPermitida(n.url, concurso.dominios_fonte_permitidos)) e.push(`${r}: url não permitida (${n.url})`);
    if (!Array.isArray(n.artigos) || !n.artigos.length) { e.push(`${r}: artigos ausentes`); continue; }
    const arts = new Set();
    for (const a of n.artigos) {
      if (!a.art || arts.has(a.art)) e.push(`${r}: artigo ausente ou repetido (${a.art})`);
      arts.add(a.art);
      if (!(Number.isInteger(a.palavras) && a.palavras > 0)) e.push(`${r}: palavras inválidas em ${a.art}`);
      if (a.ancora && !/^[a-z0-9]+$/.test(a.ancora)) e.push(`${r}: âncora inválida em ${a.art}`);
      if (a.texto !== undefined && (!Array.isArray(a.texto) || !a.texto.length || !a.texto.every(x => typeof x === 'string' && x.trim()))) e.push(`${r}: texto inválido em ${a.art}`);
    }
  }
  return e;
}
