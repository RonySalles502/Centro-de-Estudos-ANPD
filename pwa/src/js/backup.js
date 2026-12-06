// pwa/src/js/backup.js
import { validarEstado } from './state.js';

export async function sha256Hex(texto) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function criarEnvelope(estado, ns, appVersion, agoraISO) {
  return { format: ns.backupFormato, formatVersion: 1, appVersion, exportedAt: agoraISO,
    stateSha256: await sha256Hex(JSON.stringify(estado)), state: estado };
}

export async function abrirEnvelope(obj, ns, instancia) {
  if (!obj || obj.format !== ns.backupFormato) throw new Error('o arquivo não é um backup deste aplicativo');
  if (obj.formatVersion !== 1) throw new Error(`versão de backup ${obj.formatVersion} não suportada`);
  if (!obj.state || !obj.stateSha256) throw new Error('backup incompleto');
  if (await sha256Hex(JSON.stringify(obj.state)) !== obj.stateSha256) throw new Error('o arquivo está incompleto ou foi alterado');
  return validarEstado(obj.state, instancia);
}
