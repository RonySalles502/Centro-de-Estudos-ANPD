// pwa/src/js/ui/diagnostico.js
import { el } from '../dom.js';
import { ranquear } from '../priority.js';
import { minutosTopico } from '../leitura.js';

const NIVEIS = [['', '—'], ['0', '0 · nunca estudei'], ['1', '1 · noções'], ['2', '2 · estudei, com lacunas'], ['3', '3 · domino']];
export function render(ctx, main) {
  const rank = new Map(ranquear(ctx.dados.programa, ctx.dados.concurso, ctx.estado).map(r => [r.id, r]));
  const linhas = ctx.dados.programa.topicos.map(t => {
    const sel = el('select', { 'aria-label': `Autoavaliação de ${t.id}`, onchange: async e => {
      const v = e.target.value; if (v === '') delete ctx.estado.diag[t.id]; else ctx.estado.diag[t.id] = { auto: Number(v) };
      ctx.estado.plano = null; await ctx.salvar();
    } }, NIVEIS.map(([v, r]) => el('option', { value: v, selected: String(ctx.estado.diag[t.id]?.auto ?? '') === v }, r)));
    return el('tr', {}, el('td', {}, t.id), el('td', {}, t.texto), el('td', {}, sel), el('td', {}, rank.get(t.id).prioridade.toFixed(2)), el('td', {}, `${Math.round(minutosTopico(ctx.unidades, t.id))} min`));
  });
  main.append(el('section', { class: 'card' }, el('h2', {}, 'Diagnóstico'),
    el('p', { class: 'section-lead' }, 'Avalie cada tópico de 0 a 3. A partir de 20 questões respondidas num tópico, o seu desempenho passa a predominar sobre esta nota.'),
    el('table', { class: 'diag-table' }, el('thead', {}, el('tr', {}, el('th', {}, 'Tópico'), el('th', {}, 'Conteúdo'), el('th', {}, 'Autoavaliação'), el('th', {}, 'Prioridade'), el('th', {}, 'Leitura'))), el('tbody', {}, linhas))));
}
