// pwa/src/js/marcas.js — grifos por trecho de dispositivo, com detecção de texto alterado.

export const CORES = [
  { id: 'conceito', rotulo: 'Conceito' },
  { id: 'prazo', rotulo: 'Prazo/exceção' },
  { id: 'pegadinha', rotulo: 'Pegadinha' }
];
const CORES_VALIDAS = new Set(CORES.map(c => c.id));

// Hash curto e estável (djb2) do texto do dispositivo: se o texto mudar, o grifo é invalidado.
export function hashTexto(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// Acrescenta um grifo; trechos sobrepostos do mesmo dispositivo são substituídos pelo novo.
export function adicionarMarca(lista, nova) {
  if (!CORES_VALIDAS.has(nova.cor)) throw new Error('cor inválida');
  if (!(nova.fim > nova.ini)) throw new Error('trecho vazio');
  const resto = (lista || []).filter(m => m.p !== nova.p || m.fim <= nova.ini || m.ini >= nova.fim);
  return [...resto, nova].sort((a, b) => a.p - b.p || a.ini - b.ini);
}

// Remove grifos do dispositivo que se sobreponham ao trecho.
export function removerMarcas(lista, p, ini, fim) {
  return (lista || []).filter(m => m.p !== p || m.fim <= ini || m.ini >= fim);
}

// Divide o texto do dispositivo em segmentos [{texto, cor|null}] e informa grifos desatualizados.
export function segmentar(texto, marcasDoDispositivo) {
  const h = hashTexto(texto);
  const validas = [], desatualizadas = [];
  for (const m of marcasDoDispositivo || []) {
    if (m.h !== h || m.fim > texto.length) desatualizadas.push(m); else validas.push(m);
  }
  validas.sort((a, b) => a.ini - b.ini);
  const seg = [];
  let pos = 0;
  for (const m of validas) {
    if (m.ini < pos) continue;
    if (m.ini > pos) seg.push({ texto: texto.slice(pos, m.ini), cor: null });
    seg.push({ texto: texto.slice(m.ini, m.fim), cor: m.cor });
    pos = m.fim;
  }
  if (pos < texto.length) seg.push({ texto: texto.slice(pos), cor: null });
  return { segmentos: seg, desatualizadas };
}
