// pwa/src/js/state.js
export const SCHEMA = 1;
const RESPOSTAS = new Set(['C', 'E', 'B']);
const CONFIANCA = new Set(['certeza', 'duvida', 'chute']);

export function novoEstado(instancia, agoraISO) {
  return { schema: SCHEMA, instancia, criado: agoraISO, atualizado: agoraISO, diag: {}, respostas: [], conferencia: {},
    estudo: {}, revisoesFeitas: {}, incluidosManualmente: [], plano: null, execucao: {}, ui: { tema: 'light', aba: 'painel' } };
}

const objeto = v => v && typeof v === 'object' && !Array.isArray(v);

export function validarEstado(raw, instancia) {
  if (!objeto(raw)) throw new Error('estado ausente ou inválido');
  if (!Number.isInteger(raw.schema) || raw.schema < 1) throw new Error('formato de dados inválido');
  if (raw.schema > SCHEMA) throw new Error('estes dados foram criados por uma versão mais nova do aplicativo');
  if (raw.instancia !== instancia) throw new Error(`os dados pertencem a outra instância (${raw.instancia})`);
  const s = { ...novoEstado(instancia, raw.criado || new Date().toISOString()), ...raw };
  for (const k of ['diag', 'conferencia', 'estudo', 'revisoesFeitas', 'execucao', 'ui']) if (!objeto(s[k])) throw new Error(`campo ${k} inválido`);
  for (const k of ['respostas', 'incluidosManualmente']) if (!Array.isArray(s[k])) throw new Error(`campo ${k} inválido`);
  if (s.respostas.length > 50000) throw new Error('respostas excedem o limite');
  s.respostas.forEach((r, i) => {
    if (!objeto(r) || typeof r.qid !== 'string' || typeof r.topico !== 'string' || !RESPOSTAS.has(r.resposta)
      || ![true, false, null].includes(r.correta) || !CONFIANCA.has(r.confianca) || typeof r.data !== 'string') {
      throw new Error(`resposta ${i + 1} malformada`);
    }
  });
  return s;
}
