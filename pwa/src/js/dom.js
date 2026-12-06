// pwa/src/js/dom.js
export const $ = (s, r = document) => r.querySelector(s);
export function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  if (tag === 'button') n.type = 'button';
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) n.append(f instanceof Node ? f : String(f));
  return n;
}
export function toast(msg, ms = 2600) { const t = el('div', { class: 'toast', role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), ms); }
export const fmtBR = s => (s ? s.split('-').reverse().join('/') : '—');
