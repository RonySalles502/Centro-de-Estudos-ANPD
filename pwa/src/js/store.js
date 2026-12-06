// pwa/src/js/store.js
const STORE = 'state', SNAPS = 'snaps', VERSAO = 1, MAX_SNAPS = 7, INTERVALO = 6 * 3600 * 1000;
const req = r => new Promise((ok, falha) => { r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });

export async function abrir(ns) {
  const db = await new Promise((ok, falha) => {
    const r = indexedDB.open(ns.idb, VERSAO);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE); if (!d.objectStoreNames.contains(SNAPS)) d.createObjectStore(SNAPS, { keyPath: 'ts' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error);
  });
  const os = (nome, modo) => db.transaction(nome, modo).objectStore(nome);
  return {
    ler: () => req(os(STORE, 'readonly').get('main')).then(v => v || null),
    gravar: estado => req(os(STORE, 'readwrite').put(estado, 'main')).then(() => true, () => false),
    snapshots: () => req(os(SNAPS, 'readonly').getAll()).then(l => l.sort((a, b) => b.ts - a.ts)),
    async snapshot(estado) {
      const lista = await req(os(SNAPS, 'readonly').getAll());
      const agora = Date.now();
      if (lista.some(s => agora - s.ts < INTERVALO)) return;
      await req(os(SNAPS, 'readwrite').put({ ts: agora, data: JSON.stringify(estado) }));
      const velhos = lista.sort((a, b) => b.ts - a.ts).slice(MAX_SNAPS - 1);
      for (const s of velhos) await req(os(SNAPS, 'readwrite').delete(s.ts));
    }
  };
}
