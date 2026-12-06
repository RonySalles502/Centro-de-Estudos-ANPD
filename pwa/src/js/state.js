// pwa/src/js/state.js
import { ISO_RE } from './util.js';

export const SCHEMA = 2;
const RESPOSTAS = new Set(['C', 'E', 'B']);
const CONFIANCA = new Set(['certeza', 'duvida', 'chute']);

export function novoEstado(instancia, agoraISO) {
  return { schema: SCHEMA, instancia, criado: agoraISO, atualizado: agoraISO, diag: {}, respostas: [], conferencia: {},
    lidos: {}, releituras: {}, marcas: {}, notas: {}, revisoesFeitas: {}, incluidosManualmente: [], plano: null, execucao: {}, ui: { tema: 'light', aba: 'painel' } };
}

const objeto = v => v && typeof v === 'object' && !Array.isArray(v);

// Esquema 1 registrava teoria por tópico; o esquema 2 registra leitura por artigo.
// A migração preserva diagnóstico, respostas e conferências e descarta o progresso de teoria do esquema 1,
// que não tinha granularidade por artigo.
function migrar(raw) {
  if (raw.schema === 1) {
    const { estudo, ...resto } = raw;
    return { ...resto, schema: 2, lidos: {}, revisoesFeitas: {}, plano: null, execucao: {} };
  }
  return raw;
}

export function validarEstado(raw, instancia) {
  if (!objeto(raw)) throw new Error('estado ausente ou inválido');
  if (!Number.isInteger(raw.schema) || raw.schema < 1) throw new Error('formato de dados inválido');
  if (raw.schema > SCHEMA) throw new Error('estes dados foram criados por uma versão mais nova do aplicativo');
  if (raw.instancia !== instancia) throw new Error(`os dados pertencem a outra instância (${raw.instancia})`);
  const s = { ...novoEstado(instancia, raw.criado || new Date().toISOString()), ...migrar(raw) };
  for (const k of ['diag', 'conferencia', 'lidos', 'releituras', 'marcas', 'notas', 'revisoesFeitas', 'execucao', 'ui']) if (!objeto(s[k])) throw new Error(`campo ${k} inválido`);
  for (const k of ['respostas', 'incluidosManualmente']) if (!Array.isArray(s[k])) throw new Error(`campo ${k} inválido`);
  for (const [k, v] of [...Object.entries(s.lidos), ...Object.entries(s.releituras)]) if (typeof k !== 'string' || !ISO_RE.test(v)) throw new Error('registro de leitura malformado');
  for (const [k, v] of Object.entries(s.revisoesFeitas)) if (!ISO_RE.test(k) || !Array.isArray(v) || !v.every(o => [0, 1, 2].includes(o))) throw new Error('registro de revisão malformado');
  const CORES = new Set(['conceito', 'prazo', 'pegadinha']);
  for (const lista of Object.values(s.marcas)) {
    if (!Array.isArray(lista) || !lista.every(m => objeto(m) && Number.isInteger(m.p) && Number.isInteger(m.ini) && Number.isInteger(m.fim) && m.fim > m.ini && CORES.has(m.cor) && typeof m.h === 'string')) throw new Error('grifo malformado');
  }
  for (const n of Object.values(s.notas)) {
    if (!objeto(n) || typeof n.texto !== 'string' || n.texto.length > 5000 || typeof n.duvida !== 'boolean') throw new Error('anotação malformada');
  }
  if (s.respostas.length > 50000) throw new Error('respostas excedem o limite');
  s.respostas.forEach((r, i) => {
    if (!objeto(r) || typeof r.qid !== 'string' || typeof r.topico !== 'string' || !RESPOSTAS.has(r.resposta)
      || ![true, false, null].includes(r.correta) || !CONFIANCA.has(r.confianca) || typeof r.data !== 'string') {
      throw new Error(`resposta ${i + 1} malformada`);
    }
  });
  return s;
}
