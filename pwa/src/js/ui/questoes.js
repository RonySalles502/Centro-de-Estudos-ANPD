// pwa/src/js/ui/questoes.js
import { el, toast } from '../dom.js';
import { hojeLocal } from '../util.js';
import { corrigir } from '../scoring.js';
import { questoesAtivas, nomeTopico } from './comum.js';

let sessao = null;
export function render(ctx, main) {
  const ativas = questoesAtivas(ctx);
  const topicos = [...new Set(ativas.map(q => q.topico))];
  if (!sessao) {
    const sel = el('select', { 'aria-label': 'Tópico da sessão' }, el('option', { value: '' }, 'Todos os tópicos'), topicos.map(t => el('option', { value: t }, nomeTopico(ctx, t))));
    main.append(el('section', { class: 'card' }, el('h2', {}, 'Questões certo/errado'),
      el('p', { class: 'section-lead' }, `${ativas.length} questões disponíveis. Questões pendentes mostram o fundamento para você conferir ou contestar.`), sel,
      el('button', { class: 'btn', onclick: () => {
        const respondidas = new Set(ctx.estado.respostas.map(r => r.qid));
        const pool = ativas.filter(q => !sel.value || q.topico === sel.value).sort((a, b) => respondidas.has(a.id) - respondidas.has(b.id) || a.id.localeCompare(b.id));
        if (!pool.length) return toast('Nenhuma questão para esse filtro.');
        sessao = { fila: pool.slice(0, 20), i: 0, respondida: null }; ctx.ir('questoes');
      } }, 'Iniciar sessão (até 20)')));
    return;
  }
  const q = sessao.fila[sessao.i];
  const card = el('section', { class: 'card questao' }, el('p', { class: 'muted' }, `${sessao.i + 1}/${sessao.fila.length} · ${nomeTopico(ctx, q.topico)}`), el('p', { class: 'enunciado' }, q.enunciado));
  if (!sessao.respondida) {
    let conf = 'certeza';
    const confSel = el('select', { 'aria-label': 'Confiança', onchange: e => { conf = e.target.value; } }, ['certeza', 'duvida', 'chute'].map(c => el('option', { value: c }, c === 'duvida' ? 'dúvida' : c)));
    const responder = async r => {
      const correta = corrigir(q, r);
      ctx.estado.respostas.push({ qid: q.id, topico: q.topico, resposta: r, correta, confianca: conf, data: hojeLocal() });
      sessao.respondida = { r, correta }; await ctx.salvar(); ctx.ir('questoes');
    };
    card.append(el('div', { class: 'row' }, el('button', { class: 'btn', onclick: () => responder('C') }, 'Certo'), el('button', { class: 'btn', onclick: () => responder('E') }, 'Errado'),
      el('button', { class: 'btn ghost', onclick: () => responder('B') }, 'Deixar em branco'), confSel));
  } else {
    const { correta } = sessao.respondida;
    card.append(el('p', { class: correta === null ? 'muted' : correta ? 'ok' : 'erro' }, correta === null ? `Em branco. Gabarito: ${q.gabarito === 'C' ? 'Certo' : 'Errado'}.` : `${correta ? 'Acertou' : 'Errou'}. Gabarito: ${q.gabarito === 'C' ? 'Certo' : 'Errado'}.`),
      el('p', {}, q.explicacao),
      el('p', { class: 'fundamento' }, `Fundamento: ${q.fundamento.diploma}, ${q.fundamento.dispositivo} · `, el('a', { href: q.fundamento.url, target: '_blank', rel: 'noopener noreferrer' }, 'texto oficial')));
    if (q.situacao === 'pendente') {
      const marca = ctx.estado.conferencia[q.id];
      card.append(el('div', { class: 'row' }, el('span', {}, 'Questão pendente de conferência: '),
        el('button', { class: `btn sm ${marca === 'confere' ? 'active' : ''}`, onclick: async () => { ctx.estado.conferencia[q.id] = 'confere'; await ctx.salvar(); ctx.ir('questoes'); } }, 'Confere com a norma'),
        el('button', { class: `btn sm ${marca === 'contesta' ? 'active' : ''}`, onclick: async () => { ctx.estado.conferencia[q.id] = 'contesta'; await ctx.salvar(); toast('Questão contestada: sai do seu banco até ser corrigida.'); ctx.ir('questoes'); } }, 'Contestar')));
    }
    card.append(el('button', { class: 'btn', onclick: () => { sessao.i++; sessao.respondida = null; if (sessao.i >= sessao.fila.length) sessao = null; ctx.ir('questoes'); } }, sessao.i + 1 < sessao.fila.length ? 'Próxima' : 'Encerrar sessão'));
  }
  main.append(card);
}
