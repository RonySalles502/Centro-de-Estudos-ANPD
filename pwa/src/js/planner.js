// pwa/src/js/planner.js
import { addDays, ehFimDeSemana } from './util.js';
import { ranquear } from './priority.js';
import { revisoesVencidas } from './review.js';
import { indiceUnidades } from './leitura.js';

// Fase F0: dias úteis com questões e "revisão + lei seca"; fins de semana com teoria e questões (800 min/semana).
export const BLOCOS_F0 = {
  util: [{ tipo: 'QUESTOES', min: 50 }, { tipo: 'REVISAO', min: 50 }],
  fimSemana: [{ tipo: 'TEORIA', min: 100 }, { tipo: 'QUESTOES', min: 50 }]
};
export const DIAS_ANTES_F2 = 42;
export const DIAS_ANTES_F3 = 7;
export const inicioF2 = concurso => addDays(concurso.data_prova, -DIAS_ANTES_F2);

export function fase(concurso, data) {
  if (data >= addDays(concurso.data_prova, -DIAS_ANTES_F3)) return 'F3';
  if (data >= inicioF2(concurso)) return 'F2';
  return concurso.oficial ? 'F1' : 'F0';
}

const minutosRevisao = (r, indice, ritmo, fatores) =>
  r.unidades.reduce((s, id) => s + (indice.get(id)?.palavras || 0), 0) / (ritmo * fatores[r.ordem]);

// Simula a execução do plano dia a dia, de `inicio` a `ate`, a partir do estado real.
export function simular({ concurso, programa, estado, unidadesPorTopico, inicio, ate, topicosComQuestoes }) {
  const { palavras_por_minuto: ritmo, fatores_revisao: fatores, fator_releitura: fatorReleitura } = concurso.ritmo;
  const indice = indiceUnidades(unidadesPorTopico);
  const lidos = { ...(estado.lidos || {}) };
  const releituras = { ...(estado.releituras || {}) };
  const feitas = Object.fromEntries(Object.entries(estado.revisoesFeitas || {}).map(([k, v]) => [k, [...v]]));
  const ranking = ranquear(programa, concurso, estado);
  const existentes = new Set(programa.topicos.map(t => t.id));
  const manuais = (estado.incluidosManualmente || []).filter(id => existentes.has(id));
  const ordem = [...manuais, ...ranking.map(r => r.id).filter(id => !manuais.includes(id))];
  const fila = ordem.flatMap(id => (unidadesPorTopico.get(id) || []).filter(u => !lidos[u.id]));
  // Segunda leitura: quando a primeira acaba, os tópicos voltam em ordem de prioridade (lacuna medida nas questões),
  // lidos `fator_releitura` vezes mais rápido e sem gerar novas revisões espaçadas.
  const ordemReleitura = ranking.map(r => r.id);
  const filaReleitura = ordemReleitura.flatMap(id => (unidadesPorTopico.get(id) || []).filter(u => !releituras[u.id]));
  let ir = 0;
  const comQuestoes = ranking.map(r => r.id).filter(id => topicosComQuestoes.has(id));
  let i = 0, iq = 0;

  // Retira da fila unidades inteiras até `limite` minutos; com `forcar`, aceita a primeira mesmo se maior.
  const pegar = (limite, forcar) => {
    const out = []; let t = 0;
    while (i < fila.length) {
      const u = fila[i];
      if (t + u.minutos > limite && !(forcar && out.length === 0)) break;
      out.push(u); t += u.minutos; i++;
    }
    return out;
  };
  const pegarReleitura = (limite, forcar) => {
    const out = []; let t = 0;
    while (ir < filaReleitura.length) {
      const u = filaReleitura[ir];
      if (releituras[u.id]) { ir++; continue; }
      const m = u.minutos / fatorReleitura;
      if (t + m > limite && !(forcar && out.length === 0)) break;
      out.push(u); t += m; ir++;
    }
    return { out, t };
  };
  // Primeira leitura e, esgotada a fila, segunda leitura no tempo restante.
  const preencher = (b, limite, forcar, d) => {
    const novas = pegar(limite, forcar);
    novas.forEach(u => { lidos[u.id] = d; });
    b.unidades = novas.map(u => u.id);
    const usado = novas.reduce((s, u) => s + u.minutos, 0);
    if (i >= fila.length && limite - usado > 0) {
      const { out } = pegarReleitura(limite - usado, forcar && novas.length === 0);
      out.forEach(u => { releituras[u.id] = d; });
      b.releituras = out.map(u => u.id);
    }
  };

  const blocos = [];
  for (let d = inicio; d <= ate; d = addDays(d, 1)) {
    const modelo = ehFimDeSemana(d) ? BLOCOS_F0.fimSemana : BLOCOS_F0.util;
    modelo.forEach((m, k) => {
      const b = { id: `${d}-${k}`, data: d, tipo: m.tipo, min: m.min, topico: null, unidades: [], releituras: [], revisoes: [] };
      if (m.tipo === 'TEORIA') preencher(b, m.min, true, d);
      if (m.tipo === 'QUESTOES' && comQuestoes.length) b.topico = comQuestoes[iq++ % comQuestoes.length];
      if (m.tipo === 'REVISAO') {
        let resto = m.min;
        for (const r of revisoesVencidas(lidos, feitas, d)) {
          const min = minutosRevisao(r, indice, ritmo, fatores);
          if (min > resto && b.revisoes.length) break;
          b.revisoes.push({ dataRef: r.dataRef, ordem: r.ordem, unidades: r.unidades, min });
          (feitas[r.dataRef] ||= []).push(r.ordem);
          resto -= min;
          if (resto <= 0) break;
        }
        if (resto > 0) preencher(b, resto, b.revisoes.length === 0, d);
      }
      if (!b.topico) b.topico = indice.get(b.unidades[0] || b.releituras[0] || b.revisoes[0]?.unidades[0])?.topico ?? null;
      blocos.push(b);
    });
  }
  return { blocos, lidos, releituras, ranking };
}

// Tópicos que não começam (fora do plano) ou não terminam (parciais) até o início da F2.
export function triagem({ programa, unidadesPorTopico, lidosSimulados, ranking }) {
  const prio = new Map(ranking.map(r => [r.id, r.prioridade]));
  const foraDoPlano = [], parciais = [];
  for (const t of programa.topicos) {
    const us = unidadesPorTopico.get(t.id) || [];
    if (!us.length) continue;
    const lidas = us.filter(u => lidosSimulados[u.id]).length;
    if (lidas === 0) foraDoPlano.push({ id: t.id, prioridade: prio.get(t.id) ?? 0, motivo: 'não cabe na capacidade de leitura até o início da fase final' });
    else if (lidas < us.length) parciais.push({ id: t.id, percentual: Math.round((lidas / us.length) * 100) });
  }
  foraDoPlano.sort((a, b) => b.prioridade - a.prioridade || a.id.localeCompare(b.id));
  return { foraDoPlano, parciais };
}

export function gerarSemana({ concurso, programa, estado, unidadesPorTopico, semanaInicio, hoje = semanaInicio, topicosComQuestoes }) {
  const inicio = hoje > semanaInicio ? hoje : semanaInicio;
  const f = fase(concurso, inicio);
  if (f !== 'F0') throw new Error(`Fase ${f} ainda não implementada nesta versão.`);
  const fimSemana = addDays(semanaInicio, 6);
  const ate = addDays(inicioF2(concurso), -1);
  const sim = simular({ concurso, programa, estado, unidadesPorTopico, inicio, ate: ate < fimSemana ? fimSemana : ate, topicosComQuestoes });
  const blocos = sim.blocos.filter(b => b.data <= fimSemana && b.data < inicioF2(concurso));
  const { foraDoPlano, parciais } = triagem({ programa, unidadesPorTopico, lidosSimulados: sim.lidos, ranking: sim.ranking });
  return { semana: semanaInicio, blocos, foraDoPlano, parciais };
}
