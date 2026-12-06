// pwa/src/js/planner.js
import { addDays, diasEntre, ehFimDeSemana } from './util.js';
import { ranquear } from './priority.js';
import { revisoesVencidas } from './review.js';

export const BLOCOS_F0 = {
  util: [{ tipo: 'QUESTOES', min: 50 }, { tipo: 'REVISAO', min: 50 }],
  fimSemana: [{ tipo: 'TEORIA', min: 100 }, { tipo: 'QUESTOES', min: 50 }]
};
const DIAS_ANTES_F2 = 42;
const minTeoriaSemana = () => BLOCOS_F0.fimSemana.filter(b => b.tipo === 'TEORIA').reduce((s, b) => s + b.min, 0) * 2;
const estudado = (estado, id) => (estado.estudo?.[id]?.teoria || []).length > 0;

export const fase = concurso => (concurso.oficial ? 'F1' : 'F0');

export function triagem({ ranking, programa, estado, semanaInicio, dataProva }) {
  const minutos = new Map(programa.topicos.map(t => [t.id, t.minutos_teoria]));
  const semanas = Math.max(0, Math.floor(diasEntre(semanaInicio, addDays(dataProva, -DIAS_ANTES_F2)) / 7));
  let livre = semanas * minTeoriaSemana();
  const manuais = (estado.incluidosManualmente || []).filter(id => minutos.has(id) && !estudado(estado, id));
  const ordem = [...manuais, ...ranking.map(r => r.id).filter(id => !manuais.includes(id) && !estudado(estado, id))];
  const prio = new Map(ranking.map(r => [r.id, r.prioridade]));
  const fila = [], foraDoPlano = [];
  for (const id of ordem) {
    const m = minutos.get(id);
    if (m <= livre) { fila.push(id); livre -= m; }
    else foraDoPlano.push({ id, prioridade: prio.get(id) ?? 0, motivo: `capacidade de teoria esgotada até o início da F2 (${addDays(dataProva, -DIAS_ANTES_F2)})` });
  }
  return { fila, foraDoPlano };
}

export function gerarSemana({ concurso, programa, estado, semanaInicio, topicosComQuestoes }) {
  const f = fase(concurso);
  if (f !== 'F0') throw new Error(`Fase ${f} ainda não implementada nesta versão.`);
  const ranking = ranquear(programa, concurso, estado);
  const { fila, foraDoPlano } = triagem({ ranking, programa, estado, semanaInicio, dataProva: concurso.data_prova });
  const comQuestoes = ranking.map(r => r.id).filter(id => topicosComQuestoes.has(id));
  let iTeoria = 0, iQuestoes = 0;
  const usadas = new Set();
  const blocos = [];
  for (let d = 0; d < 7; d++) {
    const data = addDays(semanaInicio, d);
    if (data > concurso.data_prova) break;
    const modelo = ehFimDeSemana(data) ? BLOCOS_F0.fimSemana : BLOCOS_F0.util;
    modelo.forEach((m, i) => {
      const b = { id: `${data}-${i}`, data, tipo: m.tipo, min: m.min, topico: null };
      if (m.tipo === 'TEORIA') b.topico = fila[iTeoria++] ?? null;
      if (m.tipo === 'QUESTOES' && comQuestoes.length) b.topico = comQuestoes[iQuestoes++ % comQuestoes.length];
      if (m.tipo === 'REVISAO') {
        const r = revisoesVencidas(estado, data).find(x => !usadas.has(`${x.topico}:${x.ordem}`));
        if (r) { usadas.add(`${r.topico}:${r.ordem}`); b.topico = r.topico; b.revisao = { topico: r.topico, ordem: r.ordem }; }
      }
      blocos.push(b);
    });
  }
  return { semana: semanaInicio, blocos, foraDoPlano };
}
