// pwa/src/js/review.js
import { addDays } from './util.js';

export const INTERVALOS = [1, 7, 30];

export function revisoesVencidas(estado, data) {
  const out = [];
  for (const [topico, reg] of Object.entries(estado.estudo || {})) {
    const datas = (reg.teoria || []).slice().sort();
    if (!datas.length) continue;
    const feitas = new Set(estado.revisoesFeitas?.[topico] || []);
    INTERVALOS.forEach((dias, ordem) => {
      const dataDevida = addDays(datas[0], dias);
      if (dataDevida <= data && !feitas.has(ordem)) out.push({ topico, ordem, dataDevida });
    });
  }
  return out.sort((a, b) => a.dataDevida.localeCompare(b.dataDevida) || a.topico.localeCompare(b.topico) || a.ordem - b.ordem);
}
