// pwa/src/js/ui/comum.js
import { gerarSemana } from '../planner.js';
import { hojeLocal, inicioSemana } from '../util.js';
import { el, fmtBR } from '../dom.js';

export const nomeTopico = (ctx, id) => { const t = ctx.dados.programa.topicos.find(x => x.id === id); return t ? `${t.id} · ${t.texto}` : '—'; };
export const questoesAtivas = ctx => ctx.dados.questoes.filter(q => ctx.estado.conferencia[q.id] !== 'contesta');
export const ROTULO_REVISAO = ['revisão de 1 dia', 'revisão de 7 dias', 'revisão de 30 dias'];
const fmtMin = m => (m < 1 ? '<1' : String(Math.round(m)));

export function semanaAtual(ctx, forcar = false) {
  const hoje = hojeLocal();
  const inicio = inicioSemana(hoje);
  if (!forcar && ctx.estado.plano?.semana === inicio && ctx.estado.plano?.versao === 3) return ctx.estado.plano;
  ctx.estado.plano = {
    versao: 3,
    ...gerarSemana({ concurso: ctx.dados.concurso, programa: ctx.dados.programa, estado: ctx.estado, unidadesPorTopico: ctx.unidades,
      semanaInicio: inicio, hoje, topicosComQuestoes: new Set(questoesAtivas(ctx).map(q => q.topico)) })
  };
  ctx.salvar();
  return ctx.estado.plano;
}

// Lista de artigos com link oficial e tempo estimado, agrupados por norma em sequência.
export function listaUnidades(ctx, ids, fator = 1, titulo = '') {
  const ul = el('ul', { class: 'unidades' });
  for (const id of ids) {
    const u = ctx.indice.get(id);
    if (!u) continue;
    ul.append(el('li', {},
      el('button', { class: 'linklike', onclick: () => ctx.ler(ids, titulo, id) }, `${u.sigla}, ${u.rotulo}`),
      ` · ${u.estimado ? '≈' : ''}${fmtMin(u.minutos / fator)} min `,
      el('a', { class: 'ext', href: u.url, target: '_blank', rel: 'noopener noreferrer', title: 'Texto oficial', 'aria-label': `Texto oficial de ${u.sigla}, ${u.rotulo}` }, '↗'),
      u.estimado ? el('small', { class: 'muted' }, ' (tamanho estimado)') : null));
  }
  return ul;
}

export function conteudoBloco(ctx, b) {
  const fatores = ctx.dados.concurso.ritmo.fatores_revisao;
  const partes = [];
  for (const r of b.revisoes || []) {
    partes.push(el('p', { class: 'sub' }, `${ROTULO_REVISAO[r.ordem][0].toUpperCase()}${ROTULO_REVISAO[r.ordem].slice(1)} — leitura de ${fmtBR(r.dataRef)}`));
    partes.push(listaUnidades(ctx, r.unidades, fatores[r.ordem], `${ROTULO_REVISAO[r.ordem]} — ${fmtBR(r.dataRef)}`));
  }
  if ((b.unidades || []).length) {
    if (b.tipo === 'REVISAO') partes.push(el('p', { class: 'sub' }, b.revisoes?.length ? 'Lei seca (próximos artigos)' : 'Sem revisão vencida — lei seca (próximos artigos)'));
    partes.push(listaUnidades(ctx, b.unidades, 1, `${fmtBR(b.data)} — leitura`));
  }
  if ((b.releituras || []).length) {
    partes.push(el('p', { class: 'sub' }, `Segunda leitura (${ctx.dados.concurso.ritmo.fator_releitura}× mais rápida), por prioridade`));
    partes.push(listaUnidades(ctx, b.releituras, ctx.dados.concurso.ritmo.fator_releitura, `${fmtBR(b.data)} — segunda leitura`));
  }
  if (b.tipo === 'QUESTOES') partes.push(el('p', { class: 'sub' }, b.topico ? nomeTopico(ctx, b.topico) : 'Sessão geral'));
  if (!partes.length) partes.push(el('p', { class: 'sub' }, 'Sem conteúdo pendente para este bloco.'));
  return partes;
}

export async function marcarBloco(ctx, bloco, feito) {
  const s = ctx.estado;
  s.execucao[bloco.id] = { feito, em: new Date().toISOString() };
  for (const id of bloco.unidades || []) {
    if (feito) { if (!s.lidos[id]) s.lidos[id] = bloco.data; }
    else if (s.lidos[id] === bloco.data) delete s.lidos[id];
  }
  for (const id of bloco.releituras || []) {
    if (feito) { if (!s.releituras[id]) s.releituras[id] = bloco.data; }
    else if (s.releituras[id] === bloco.data) delete s.releituras[id];
  }
  for (const r of bloco.revisoes || []) {
    const lista = new Set(s.revisoesFeitas[r.dataRef] || []);
    feito ? lista.add(r.ordem) : lista.delete(r.ordem);
    if (lista.size) s.revisoesFeitas[r.dataRef] = [...lista].sort(); else delete s.revisoesFeitas[r.dataRef];
  }
  await ctx.salvar();
}
