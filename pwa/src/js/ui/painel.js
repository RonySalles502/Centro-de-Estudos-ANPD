// pwa/src/js/ui/painel.js
import { el, fmtBR } from '../dom.js';
import { hojeLocal } from '../util.js';
import { semanaAtual, conteudoBloco, marcarBloco } from './comum.js';
import { placar } from '../scoring.js';

const ROTULO = { TEORIA: 'Teoria', QUESTOES: 'Questões certo/errado', REVISAO: 'Revisão e lei seca' };
export function render(ctx, main) {
  const plano = semanaAtual(ctx);
  const hoje = hojeLocal();
  const blocos = plano.blocos.filter(b => b.data === hoje);
  const p = placar(ctx.estado.respostas, ctx.dados.concurso.formato_objetiva.pontuacao);
  const diagFeito = Object.keys(ctx.estado.diag).length;
  const total = ctx.indice.size, lidas = Object.keys(ctx.estado.lidos).filter(id => ctx.indice.has(id)).length;
  main.append(
    el('section', { class: 'card dashboard-hero' }, el('h2', {}, `Hoje, ${fmtBR(hoje)}`),
      blocos.length ? el('ul', { class: 'agenda' }, blocos.map(b => el('li', { class: `ciclo-${b.tipo.toLowerCase()} ${ctx.estado.execucao[b.id]?.feito ? 'done' : ''}` },
        el('label', {}, el('input', { type: 'checkbox', checked: !!ctx.estado.execucao[b.id]?.feito, onchange: async e => { await marcarBloco(ctx, b, e.target.checked); ctx.ir('painel'); } }),
          el('b', {}, ` ${ROTULO[b.tipo]} · ${b.min} min`)),
        ...conteudoBloco(ctx, b))))
        : el('p', {}, 'Nenhum bloco para hoje.')),
    el('section', { class: 'card' }, el('h3', {}, 'Situação'),
      el('p', {}, `Leitura: ${lidas} de ${total} artigos lidos.`),
      el('p', {}, `Diagnóstico: ${diagFeito} de ${ctx.dados.programa.topicos.length} tópicos avaliados.`),
      el('p', {}, `Questões: ${p.acertos} acertos, ${p.erros} erros, ${p.brancos} em branco · saldo líquido ${p.liquido}.`),
      el('p', {}, `Fora do plano: ${plano.foraDoPlano.length} tópico(s) · incompletos: ${(plano.parciais || []).length}.`),
      diagFeito < ctx.dados.programa.topicos.length ? el('button', { class: 'btn', onclick: () => ctx.ir('diagnostico') }, 'Completar diagnóstico') : null)
  );
}
