// pwa/src/js/ui/dados.js
import { el, toast } from '../dom.js';
import { criarEnvelope, abrirEnvelope } from '../backup.js';
import { novoEstado, validarEstado } from '../state.js';
import { hojeLocal } from '../util.js';

async function baixar(ctx, sufixo = '') {
  const env = await criarEnvelope(ctx.estado, ctx.ns, ctx.appVersion, new Date().toISOString());
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(env)], { type: 'application/json' })), download: `${ctx.ns.backupFormato}-${hojeLocal()}${sufixo}.json` });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function secaoDuvidas(ctx) {
  const notas = Object.entries(ctx.estado.notas).map(([id, n]) => ({ u: ctx.indice.get(id), id, ...n })).filter(x => x.u);
  const duvidas = notas.filter(n => n.duvida);
  const grifos = Object.values(ctx.estado.marcas).reduce((s, l) => s + l.length, 0);
  const texto = duvidas.map(n => `${n.u.sigla}, ${n.u.rotulo}${n.texto ? ` — ${n.texto}` : ''}`).join('\n');
  return el('section', { class: 'card' }, el('h3', {}, 'Dúvidas e anotações'),
    el('p', {}, `${grifos} grifo(s), ${notas.filter(n => n.texto).length} anotação(ões), ${duvidas.length} dúvida(s).`),
    duvidas.length ? el('ul', {}, duvidas.map(n => el('li', {}, el('button', { class: 'linklike', onclick: () => ctx.ler([n.id], 'Dúvida', n.id) }, `${n.u.sigla}, ${n.u.rotulo}`), n.texto ? ` — ${n.texto}` : ''))) : null,
    duvidas.length ? el('button', { class: 'btn sm', onclick: () => navigator.clipboard.writeText(texto).then(() => toast('Lista de dúvidas copiada.')) }, 'Copiar dúvidas para tirar no chat') : null);
}

export function render(ctx, main) {
  const input = el('input', { type: 'file', accept: 'application/json', onchange: async e => {
    try {
      const estado = await abrirEnvelope(JSON.parse(await e.target.files[0].text()), ctx.ns, ctx.dados.concurso.instancia);
      await baixar(ctx, '-pre-restauracao'); ctx.estado = estado; await ctx.salvar(); toast('Backup restaurado.'); ctx.ir('painel');
    } catch (err) { toast(`Backup recusado: ${err.message}`, 6000); }
  } });
  const contestadas = Object.entries(ctx.estado.conferencia).filter(([, v]) => v === 'contesta').map(([k]) => k);
  const snaps = el('ul', {});
  ctx.store.snapshots().then(l => l.forEach(s => snaps.append(el('li', {}, new Date(s.ts).toLocaleString('pt-BR'), ' ',
    el('button', { class: 'btn sm', onclick: async () => {
      try { const est = validarEstado(JSON.parse(s.data), ctx.dados.concurso.instancia); await baixar(ctx, '-pre-snapshot'); ctx.estado = est; await ctx.salvar(); toast('Cópia local restaurada.'); ctx.ir('painel'); }
      catch (err) { toast(`Cópia inválida: ${err.message}`, 6000); }
    } }, 'Restaurar')))));
  main.append(
    el('section', { class: 'card' }, el('h2', {}, 'Cópia de segurança'),
      el('p', { class: 'section-lead' }, 'Seus dados ficam só neste navegador. Exporte uma cópia pelo menos uma vez por semana.'),
      el('button', { class: 'btn', onclick: () => baixar(ctx) }, 'Baixar cópia de segurança'), el('label', { class: 'btn ghost' }, 'Restaurar de arquivo', input)),
    el('section', { class: 'card' }, el('h3', {}, 'Cópias locais automáticas'), snaps),
    secaoDuvidas(ctx),
    el('section', { class: 'card' }, el('h3', {}, 'Questões contestadas'),
      contestadas.length ? el('p', {}, contestadas.join(', ')) : el('p', {}, 'Nenhuma.'),
      contestadas.length ? el('button', { class: 'btn sm', onclick: () => navigator.clipboard.writeText(contestadas.join('\n')).then(() => toast('Lista copiada.')) }, 'Copiar lista para correção') : null),
    el('section', { class: 'card' }, el('h3', {}, 'Reiniciar'),
      el('button', { class: 'btn danger', onclick: async () => {
        if (!confirm('Apagar todo o progresso deste navegador? Uma cópia será baixada antes.')) return;
        await baixar(ctx, '-antes-de-zerar'); ctx.estado = novoEstado(ctx.dados.concurso.instancia, new Date().toISOString()); await ctx.salvar(); ctx.ir('painel');
      } }, 'Reiniciar progresso'))
  );
}
