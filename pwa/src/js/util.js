// pwa/src/js/util.js
export const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const iso = d => d.toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = parseISO(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const diasEntre = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const diaSemana = s => parseISO(s).getUTCDay();
export const ehFimDeSemana = s => { const d = diaSemana(s); return d === 0 || d === 6; };
export const inicioSemana = s => addDays(s, -((diaSemana(s) + 6) % 7));
export const hojeLocal = (now = new Date()) => iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
