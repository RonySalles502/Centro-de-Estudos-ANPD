// pwa/src/js/ui/leitor.js — leitura dos artigos dentro do app, com grifos, anotações e dúvidas
import { el, fmtBR, toast } from '../dom.js';
import { CORES, hashTexto, adicionarMarca, removerMarcas, segmentar } from '../marcas.js';

// Classe de recuo conforme o tipo de dispositivo (caput, parágrafo, inciso, alínea, item).
export function classeDispositivo(t) {
  if (/^Art\./.test(t)) return 'caput';
  if (/^(§|Parágrafo único)/.test(t)) return 'par';
  if (/^[IVXLC]+(-[A-Z])?\s*[-–]/.test(t)) return 'inc';
  if (/^[a-z]\)/.test(t)) return 'ali';
  if (/^\d+\./.test(t)) return 'item';
  return 'outro';
}

const idDom = id => `u-${id.replace(/[^a-zA-Z0-9]/g, '-')}`;

function paragrafo(ctx, u, t, p) {
  const { segmentos } = segmentar(t, (ctx.estado.marcas[u.id] || []).filter(m => m.p === p));
  return el('p', { class: `disp ${classeDispositivo(t)}`, 'data-u': u.id, 'data-p': String(p) },
    segmentos.map(s => (s.cor ? el('mark', { class: `c-${s.cor}` }, s.texto) : s.texto)));
}

function rodapeArtigo(ctx, u, redesenhar) {
  const nota = ctx.estado.notas[u.id] || { texto: '', duvida: false };
  const salvarNota = async (mudancas) => {
    const n = { ...nota, ...mudancas, em: new Date().toISOString() };
    if (!n.texto.trim() && !n.duvida) delete ctx.estado.notas[u.id]; else ctx.estado.notas[u.id] = n;
    Object.assign(nota, n);
    await ctx.salvar();
  };
  const area = el('textarea', { class: 'nota', rows: '3', maxlength: '5000', placeholder: 'Anotação sobre este artigo', hidden: !nota.texto,
    onchange: e => salvarNota({ texto: e.target.value }) });
  area.value = nota.texto;
  return el('div', { class: 'artigo-acoes' },
    el('button', { class: 'btn sm ghost', onclick: () => { area.hidden = !area.hidden; if (!area.hidden) area.focus(); } }, nota.texto ? 'Anotação' : 'Anotar'),
    el('button', { class: `btn sm ghost ${nota.duvida ? 'active' : ''}`, 'aria-pressed': nota.duvida ? 'true' : 'false',
      onclick: async () => { await salvarNota({ duvida: !nota.duvida }); redesenhar(); } }, nota.duvida ? 'Dúvida marcada' : 'Marcar dúvida'),
    area);
}

export function blocoArtigo(ctx, u, redesenhar) {
  const art = el('article', { class: 'artigo', id: idDom(u.id) },
    el('header', {}, el('h3', {}, `${u.sigla}, ${u.rotulo}`),
      el('a', { class: 'oficial', href: u.url, target: '_blank', rel: 'noopener noreferrer' }, 'texto oficial ↗')));
  if (u.texto) {
    u.texto.forEach((t, p) => art.append(paragrafo(ctx, u, t, p)));
    const velhas = (ctx.estado.marcas[u.id] || []).filter(m => !u.texto[m.p] || m.h !== hashTexto(u.texto[m.p])).length;
    if (velhas) art.append(el('p', { class: 'captura' }, `${velhas} grifo(s) não aplicado(s): o texto do dispositivo mudou desde a marcação.`));
    if (u.capturado) art.append(el('p', { class: 'captura' }, `Texto capturado em ${fmtBR(u.capturado)} da fonte oficial. Confira no link em caso de alteração posterior.`));
  } else {
    art.append(el('p', { class: 'captura' }, 'Texto ainda não incorporado ao app (fonte oficial indisponível na captura). Use o link do texto oficial.'));
  }
  art.append(rodapeArtigo(ctx, u, redesenhar));
  return art;
}

// Posição do caractere (node, offset) dentro do texto do parágrafo.
function deslocamento(paragrafoEl, node, offset) {
  const r = document.createRange();
  r.selectNodeContents(paragrafoEl);
  r.setEnd(node, offset);
  return r.toString().length;
}

const dispDe = n => (n.nodeType === 1 ? n : n.parentElement)?.closest('.disp');

function selecaoNoDispositivo() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  const pa = dispDe(r.startContainer), pb = dispDe(r.endContainer);
  if (!pa || pa !== pb) return null;
  const ini = deslocamento(pa, r.startContainer, r.startOffset);
  const fim = deslocamento(pa, r.endContainer, r.endOffset);
  if (fim <= ini) return null;
  return { u: pa.dataset.u, p: Number(pa.dataset.p), ini, fim, texto: pa.textContent };
}

let ouvinte = null;
export const desligar = () => { if (ouvinte) document.removeEventListener('selectionchange', ouvinte); ouvinte = null; document.querySelectorAll('.marca-barra').forEach(b => b.remove()); };

export function render(ctx, main) {
  const { ids, titulo, volta } = ctx.leitura;
  const unidades = ids.map(id => ctx.indice.get(id)).filter(Boolean);
  const voltar = () => { desligar(); ctx.leitura = null; ctx.ir(volta || 'painel'); };
  const redesenhar = () => { const y = window.scrollY; ctx.leitura.foco = null; ctx.ir('leitor'); window.scrollTo(0, y); };

  let pendente = null;
  const aplicar = async cor => {
    if (!pendente) return;
    const lista = ctx.estado.marcas[pendente.u] || [];
    ctx.estado.marcas[pendente.u] = cor
      ? adicionarMarca(lista, { p: pendente.p, ini: pendente.ini, fim: pendente.fim, cor, h: hashTexto(pendente.texto) })
      : removerMarcas(lista, pendente.p, pendente.ini, pendente.fim);
    if (!ctx.estado.marcas[pendente.u].length) delete ctx.estado.marcas[pendente.u];
    window.getSelection()?.removeAllRanges();
    pendente = null;
    await ctx.salvar();
    redesenhar();
  };
  desligar();
  const barra = el('div', { class: 'marca-barra', hidden: true, role: 'toolbar', 'aria-label': 'Grifar trecho selecionado', onpointerdown: e => e.preventDefault() },
    CORES.map(c => el('button', { class: `btn sm grifo-${c.id}`, onclick: () => aplicar(c.id) }, c.rotulo)),
    el('button', { class: 'btn sm ghost', onclick: () => aplicar(null) }, 'Limpar'));
  document.body.append(barra);
  ouvinte = () => { pendente = selecaoNoDispositivo(); barra.hidden = !pendente; };
  document.addEventListener('selectionchange', ouvinte);

  main.append(el('section', { class: 'card leitor' },
    el('div', { class: 'leitor-topo' }, el('button', { class: 'btn sm', onclick: voltar }, '← Voltar'), el('span', { class: 'muted' }, titulo || '')),
    el('p', { class: 'legenda' }, 'Selecione um trecho para grifar: ', CORES.flatMap((c, i) => (i ? [' · ', el('mark', { class: `c-${c.id}` }, c.rotulo)] : [el('mark', { class: `c-${c.id}` }, c.rotulo)]))),
    unidades.map(u => blocoArtigo(ctx, u, redesenhar)),
    el('button', { class: 'btn', onclick: voltar }, 'Concluir leitura e voltar')));
  const foco = ctx.leitura.foco && document.getElementById(idDom(ctx.leitura.foco));
  if (foco) requestAnimationFrame(() => {
    const topo = document.querySelector('header.top');
    const fixo = topo && getComputedStyle(topo).position === 'sticky' ? topo.offsetHeight : 0;
    window.scrollTo({ top: foco.getBoundingClientRect().top + window.scrollY - fixo - 8 });
  });
  if (unidades.some(u => !u.texto)) toast('Alguns artigos ainda não têm texto no app; use o link oficial.');
}
