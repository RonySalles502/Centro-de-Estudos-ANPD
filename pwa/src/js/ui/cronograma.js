// pwa/src/js/ui/cronograma.js
import { el, fmtBR } from '../dom.js';
import { semanaAtual, nomeTopico, marcarBloco } from './comum.js';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ROTULO = { TEORIA: 'Teoria', QUESTOES: 'Questões', REVISAO: 'Revisão' };
export function render(ctx, main) {
  const plano = semanaAtual(ctx);
  const porDia = Object.groupBy(plano.blocos, b => b.data);
  const card = el('section', { class: 'card' }, el('h2', {}, `Semana de ${fmtBR(plano.semana)}`),
    el('button', { class: 'btn sm', onclick: () => { semanaAtual(ctx, true); ctx.ir('cronograma'); } }, 'Recalcular semana'));
  for (const [data, blocos] of Object.entries(porDia)) {
    card.append(el('h3', {}, `${DIAS[new Date(`${data}T12:00:00Z`).getUTCDay()]}, ${fmtBR(data)}`),
      el('ul', { class: 'agenda' }, blocos.map(b => el('li', { class: `ciclo-${b.tipo.toLowerCase()}` },
        el('label', {}, el('input', { type: 'checkbox', checked: !!ctx.estado.execucao[b.id]?.feito, onchange: e => marcarBloco(ctx, b, e.target.checked) }),
          ` ${ROTULO[b.tipo]} · ${b.min} min · `, b.topico ? nomeTopico(ctx, b.topico) : 'livre',
          b.revisao ? ` (revisão ${['1 dia', '7 dias', '30 dias'][b.revisao.ordem]})` : '')))));
  }
  const fora = el('section', { class: 'card' }, el('h2', {}, 'Fora do plano'),
    el('p', { class: 'section-lead' }, 'Tópicos que não cabem na capacidade de teoria até o início da fase final. Incluir um deles desloca o último da fila.'),
    plano.foraDoPlano.length ? el('ul', {}, plano.foraDoPlano.map(f => el('li', {}, `${nomeTopico(ctx, f.id)} — ${f.motivo} `,
      el('button', { class: 'btn sm', onclick: async () => { ctx.estado.incluidosManualmente.push(f.id); semanaAtual(ctx, true); await ctx.salvar(); ctx.ir('cronograma'); } }, 'Incluir'))))
      : el('p', {}, 'Nenhum tópico fora do plano.'));
  main.append(card, fora);
}
