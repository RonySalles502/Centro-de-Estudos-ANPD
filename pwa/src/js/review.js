// pwa/src/js/review.js
import { addDays } from './util.js';

export const INTERVALOS = [1, 7, 30];

// lidos: { unidadeId: dataISO }  ·  revisoesFeitas: { dataRef: [ordens] }
// Cada dia de leitura gera três revisões (1, 7 e 30 dias) do conjunto lido naquele dia.
export function revisoesVencidas(lidos, revisoesFeitas, data) {
  const porData = new Map();
  for (const [id, d] of Object.entries(lidos || {})) {
    if (!porData.has(d)) porData.set(d, []);
    porData.get(d).push(id);
  }
  const out = [];
  for (const [dataRef, unidades] of porData) {
    const feitas = new Set(revisoesFeitas?.[dataRef] || []);
    INTERVALOS.forEach((dias, ordem) => {
      const dataDevida = addDays(dataRef, dias);
      if (dataDevida <= data && !feitas.has(ordem)) out.push({ dataRef, ordem, dataDevida, unidades: unidades.slice().sort() });
    });
  }
  return out.sort((a, b) => a.dataDevida.localeCompare(b.dataDevida) || a.dataRef.localeCompare(b.dataRef) || a.ordem - b.ordem);
}
