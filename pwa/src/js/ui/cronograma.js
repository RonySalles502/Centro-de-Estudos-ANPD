// pwa/src/js/ui/cronograma.js
import { el, fmtBR } from '../dom.js';
import { semanaAtual, nomeTopico, marcarBloco, conteudoBloco } from './comum.js';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ROTULO = { TEORIA: 'Teoria', QUESTOES: 'Questões', REVISAO: 'Revisão e lei seca' };
export function render(ctx, main) {
  const plano = semanaAtual(ctx);
  const porDia = Object.groupBy(plano.blocos, b => b.data);
  const card = el('section', { class: 'card' }, el('h2', {}, `Semana de ${fmtBR(plano.semana)}`),
    el('p', { class: 'section-lead' }, `Cada artigo leva ao texto oficial. Tempo calculado a ${ctx.dados.concurso.ritmo.palavras_por_minuto} palavras por minuto; nas revisões, leitura ${ctx.dados.concurso.ritmo.fatores_revisao.join(', ')} vezes mais rápida.`),
    el('button', { class: 'btn sm', onclick: () => { semanaAtual(ctx, true); ctx.ir('cronograma'); } }, 'Recalcular semana'));
  for (const [data, blocos] of Object.entries(porDia)) {
    card.append(el('h3', {}, `${DIAS[new Date(`${data}T12:00:00Z`).getUTCDay()]}, ${fmtBR(data)}`),
      el('ul', { class: 'agenda' }, blocos.map(b => el('li', { class: `ciclo-${b.tipo.toLowerCase()} ${ctx.estado.execucao[b.id]?.feito ? 'done' : ''}` },
        el('label', {}, el('input', { type: 'checkbox', checked: !!ctx.estado.execucao[b.id]?.feito, onchange: async e => { await marcarBloco(ctx, b, e.target.checked); ctx.ir('cronograma'); } }),
          el('b', {}, ` ${ROTULO[b.tipo]} · ${b.min} min`)),
        ...conteudoBloco(ctx, b)))));
  }
  const fora = el('section', { class: 'card' }, el('h2', {}, 'Fora do plano'),
    el('p', { class: 'section-lead' }, 'Tópicos cuja leitura não começa antes da fase final. Incluir um deles o coloca no início da fila e empurra os demais.'),
    plano.foraDoPlano.length ? el('ul', {}, plano.foraDoPlano.map(f => el('li', {}, `${nomeTopico(ctx, f.id)} — ${f.motivo} `,
      el('button', { class: 'btn sm', onclick: async () => { ctx.estado.incluidosManualmente.push(f.id); semanaAtual(ctx, true); await ctx.salvar(); ctx.ir('cronograma'); } }, 'Incluir'))))
      : el('p', {}, 'Nenhum tópico fora do plano.'),
    (plano.parciais || []).length ? el('p', { class: 'muted' }, `Leitura incompleta até a fase final: ${plano.parciais.map(p => `${p.id} (${p.percentual}%)`).join(', ')}.`) : null);
  main.append(card, fora);
}
