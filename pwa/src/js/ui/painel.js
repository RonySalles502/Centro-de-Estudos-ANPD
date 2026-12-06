// pwa/src/js/ui/painel.js
import { el, fmtBR } from '../dom.js';
import { hojeLocal } from '../util.js';
import { semanaAtual, nomeTopico } from './comum.js';
import { placar } from '../scoring.js';

const ROTULO = { TEORIA: 'Teoria nova', QUESTOES: 'Questões certo/errado', REVISAO: 'Revisão / lei seca' };
export function render(ctx, main) {
  const plano = semanaAtual(ctx);
  const hoje = hojeLocal();
  const blocos = plano.blocos.filter(b => b.data === hoje);
  const p = placar(ctx.estado.respostas, ctx.dados.concurso.formato_objetiva.pontuacao);
  const diagFeito = Object.keys(ctx.estado.diag).length;
  main.append(
    el('section', { class: 'card dashboard-hero' }, el('h2', {}, `Hoje, ${fmtBR(hoje)}`),
      blocos.length ? el('ul', { class: 'agenda' }, blocos.map(b => el('li', { class: ctx.estado.execucao[b.id]?.feito ? 'done' : '' },
        el('b', {}, `${ROTULO[b.tipo]} · ${b.min} min`), ' ', b.topico ? nomeTopico(ctx, b.topico) : (b.tipo === 'REVISAO' ? 'Sem revisão vencida: lei seca do tópico de maior prioridade' : 'Sessão geral'))))
        : el('p', {}, 'Nenhum bloco para hoje.')),
    el('section', { class: 'card' }, el('h3', {}, 'Situação'),
      el('p', {}, `Diagnóstico: ${diagFeito} de ${ctx.dados.programa.topicos.length} tópicos avaliados.`),
      el('p', {}, `Questões: ${p.acertos} acertos, ${p.erros} erros, ${p.brancos} em branco · saldo líquido ${p.liquido}.`),
      el('p', {}, `Fora do plano: ${plano.foraDoPlano.length} tópico(s).`),
      diagFeito < ctx.dados.programa.topicos.length ? el('button', { class: 'btn', onclick: () => ctx.ir('diagnostico') }, 'Completar diagnóstico') : null)
  );
}
