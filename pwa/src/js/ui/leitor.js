// pwa/src/js/ui/leitor.js — leitura dos artigos dentro do app
import { el, fmtBR } from '../dom.js';

// Classe de recuo conforme o tipo de dispositivo (caput, parágrafo, inciso, alínea, item).
export function classeDispositivo(t) {
  if (/^Art\./.test(t)) return 'caput';
  if (/^(§|Parágrafo único)/.test(t)) return 'par';
  if (/^[IVXLC]+(-[A-Z])?\s*[-–]/.test(t)) return 'inc';
  if (/^[a-z]\)/.test(t)) return 'ali';
  if (/^\d+\./.test(t)) return 'item';
  return 'outro';
}

export function blocoArtigo(u) {
  const art = el('article', { class: 'artigo', id: `u-${u.id.replace(/[^a-zA-Z0-9]/g, '-')}` },
    el('header', {}, el('h3', {}, `${u.sigla}, ${u.rotulo}`),
      el('a', { class: 'oficial', href: u.url, target: '_blank', rel: 'noopener noreferrer' }, 'texto oficial ↗')));
  if (u.texto) {
    for (const t of u.texto) art.append(el('p', { class: `disp ${classeDispositivo(t)}` }, t));
    if (u.capturado) art.append(el('p', { class: 'captura' }, `Texto capturado em ${fmtBR(u.capturado)} da fonte oficial. Confira no link em caso de alteração posterior.`));
  } else {
    art.append(el('p', { class: 'captura' }, 'Texto ainda não incorporado ao app (fonte oficial indisponível na captura). Use o link do texto oficial.'));
  }
  return art;
}

export function render(ctx, main) {
  const { ids, titulo, volta } = ctx.leitura;
  const unidades = ids.map(id => ctx.indice.get(id)).filter(Boolean);
  const voltar = () => { ctx.leitura = null; ctx.ir(volta || 'painel'); };
  main.append(el('section', { class: 'card leitor' },
    el('div', { class: 'leitor-topo' }, el('button', { class: 'btn sm', onclick: voltar }, '← Voltar'), el('span', { class: 'muted' }, titulo || '')),
    unidades.map(blocoArtigo),
    el('button', { class: 'btn', onclick: voltar }, 'Concluir leitura e voltar')));
  const foco = ctx.leitura.foco && document.getElementById(`u-${ctx.leitura.foco.replace(/[^a-zA-Z0-9]/g, '-')}`);
  if (foco) requestAnimationFrame(() => {
    const topo = document.querySelector('header.top');
    const fixo = topo && getComputedStyle(topo).position === 'sticky' ? topo.offsetHeight : 0;
    window.scrollTo({ top: foco.getBoundingClientRect().top + window.scrollY - fixo - 8 });
  });
}
