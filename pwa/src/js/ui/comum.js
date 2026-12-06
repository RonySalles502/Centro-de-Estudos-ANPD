// pwa/src/js/ui/comum.js
import { gerarSemana } from '../planner.js';
import { hojeLocal, inicioSemana } from '../util.js';

export const nomeTopico = (ctx, id) => { const t = ctx.dados.programa.topicos.find(x => x.id === id); return t ? `${t.id} · ${t.texto}` : '—'; };
export const questoesAtivas = ctx => ctx.dados.questoes.filter(q => ctx.estado.conferencia[q.id] !== 'contesta');

export function semanaAtual(ctx, forcar = false) {
  const inicio = inicioSemana(hojeLocal());
  if (!forcar && ctx.estado.plano?.semana === inicio) return ctx.estado.plano;
  ctx.estado.plano = gerarSemana({ concurso: ctx.dados.concurso, programa: ctx.dados.programa, estado: ctx.estado, semanaInicio: inicio,
    topicosComQuestoes: new Set(questoesAtivas(ctx).map(q => q.topico)) });
  ctx.salvar();
  return ctx.estado.plano;
}

export async function marcarBloco(ctx, bloco, feito) {
  const s = ctx.estado;
  s.execucao[bloco.id] = { feito, em: new Date().toISOString() };
  if (bloco.tipo === 'TEORIA' && bloco.topico) {
    const reg = (s.estudo[bloco.topico] ||= { teoria: [] });
    reg.teoria = feito ? [...new Set([...reg.teoria, bloco.data])] : reg.teoria.filter(d => d !== bloco.data);
  }
  if (bloco.revisao) {
    const lista = new Set(s.revisoesFeitas[bloco.revisao.topico] || []);
    feito ? lista.add(bloco.revisao.ordem) : lista.delete(bloco.revisao.ordem);
    s.revisoesFeitas[bloco.revisao.topico] = [...lista].sort();
  }
  await ctx.salvar();
}
