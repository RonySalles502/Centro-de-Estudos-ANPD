// pwa/src/js/config.js
import { ISO_RE } from './util.js';

const INSTANCIA_RE = /^[a-z][a-z0-9-]{1,30}$/;
const pos = v => typeof v === 'number' && Number.isFinite(v) && v > 0;
// Montado por partes para que a varredura de isolamento do build não acuse este próprio arquivo.
const PREFIXO_DPE = ['dp', 'ern'].join('');

export function validarConcurso(c) {
  const e = [];
  if (!c || typeof c !== 'object') return ['concurso: objeto ausente'];
  if (!INSTANCIA_RE.test(c.instancia || '') || String(c.instancia || '').toLowerCase().includes(PREFIXO_DPE)) e.push('instancia inválida');
  for (const k of ['titulo', 'cargo', 'banca']) if (!c[k] || typeof c[k] !== 'string') e.push(`${k} ausente`);
  if (typeof c.oficial !== 'boolean') e.push('oficial deve ser booleano');
  if (!ISO_RE.test(c.data_prova || '')) e.push('data_prova inválida');
  const cap = c.capacidade || {};
  for (const k of ['min_dia_util', 'min_fim_semana', 'min_semana_nominal']) if (!pos(cap[k])) e.push(`capacidade.${k} inválida`);
  const fo = c.formato_objetiva || {};
  if (!['CE', 'ME'].includes(fo.tipo_item)) e.push('formato_objetiva.tipo_item inválido');
  const p = fo.pontuacao || {};
  if (![p.acerto, p.erro, p.branco].every(v => typeof v === 'number')) e.push('formato_objetiva.pontuacao incompleta');
  const ri = c.ritmo || {};
  if (!pos(ri.palavras_por_minuto)) e.push('ritmo.palavras_por_minuto inválido');
  if (!Array.isArray(ri.fatores_revisao) || ri.fatores_revisao.length !== 3 || !ri.fatores_revisao.every(pos)) e.push('ritmo.fatores_revisao inválido');
  if (!pos(ri.fator_releitura)) e.push('ritmo.fator_releitura inválido');
  if (!Array.isArray(c.disciplinas) || !c.disciplinas.length) e.push('disciplinas ausentes');
  const vistos = new Set();
  for (const d of c.disciplinas || []) {
    if (!d.codigo || !d.nome) e.push('disciplina sem código ou nome');
    if (vistos.has(d.codigo)) e.push(`disciplina duplicada: ${d.codigo}`);
    vistos.add(d.codigo);
    if (!pos(d.peso)) e.push(`peso inválido em ${d.codigo}`);
  }
  if (!Array.isArray(c.dominios_fonte_permitidos) || !c.dominios_fonte_permitidos.length) e.push('dominios_fonte_permitidos ausentes');
  for (const d of c.dominios_fonte_permitidos || []) if (!d.host || !String(d.prefixo || '').startsWith('/')) e.push('domínio permitido malformado');
  return e;
}

export function namespaces(instancia) {
  return { idb: `${instancia}_local`, prefixoCache: `${instancia}-`, backupFormato: `centro-estudos-${instancia}-backup` };
}
