// pwa/src/js/priority.js
export const LIMIAR_RESPOSTAS = 20;

export function estatisticasTopico(respostas, topicoId) {
  let respondidas = 0, erros = 0;
  for (const r of respostas || []) {
    if (r.topico !== topicoId || r.correta === null || r.correta === undefined) continue;
    respondidas++; if (r.correta === false) erros++;
  }
  return { respondidas, erros };
}

export function lacuna({ auto, respondidas, erros }) {
  const a = auto === null || auto === undefined ? 1 : auto;
  const base = 1 - a / 3;
  if (respondidas < LIMIAR_RESPOSTAS) return base;
  return 0.2 * base + 0.8 * (erros / respondidas);
}

export function ranquear(programa, concurso, estado) {
  const pesos = new Map(concurso.disciplinas.map(d => [d.codigo, d.peso]));
  return programa.topicos.map(t => {
    const l = lacuna({ auto: estado.diag?.[t.id]?.auto ?? null, ...estatisticasTopico(estado.respostas, t.id) });
    return { id: t.id, lacuna: l, prioridade: (pesos.get(t.disciplina) || 0) * t.peso * l * t.incidencia };
  }).sort((a, b) => b.prioridade - a.prioridade || a.id.localeCompare(b.id));
}
