// pwa/src/js/app.js
import { namespaces } from './config.js';
import { novoEstado, validarEstado } from './state.js';
import { sha256Hex } from './backup.js';
import { abrir } from './store.js';
import { el, $, toast, fmtBR } from './dom.js';
import { hojeLocal, diasEntre } from './util.js';
import { fase } from './planner.js';
import { expandirUnidades, indiceUnidades } from './leitura.js';
import * as painel from './ui/painel.js';
import * as diagnostico from './ui/diagnostico.js';
import * as cronograma from './ui/cronograma.js';
import * as questoes from './ui/questoes.js';
import * as dados from './ui/dados.js';
import * as leitor from './ui/leitor.js';

const ABAS = [['painel', 'Painel', painel], ['diagnostico', 'Diagnóstico', diagnostico], ['cronograma', 'Cronograma', cronograma], ['questoes', 'Questões', questoes], ['dados', 'Dados', dados]];

async function carregarConteudo() {
  const man = await fetch('./content/manifest.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('manifesto indisponível'); return r.json(); });
  const texto = await fetch(`./content/${man.core.file}`).then(r => r.text());
  if (await sha256Hex(texto) !== man.core.sha256) throw new Error('o conteúdo falhou na verificação de integridade');
  return { man, dados: JSON.parse(texto) };
}

async function boot() {
  const { man, dados: conteudo } = await carregarConteudo();
  const ns = namespaces(conteudo.concurso.instancia);
  const store = await abrir(ns);
  const bruto = await store.ler();
  const estado = bruto ? validarEstado(bruto, conteudo.concurso.instancia) : novoEstado(conteudo.concurso.instancia, new Date().toISOString());
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  let ctx = null;
  ctx = {
    dados: conteudo, estado, ns, appVersion: man.appVersion, store,
    unidades: expandirUnidades(conteudo.programa, conteudo.leituras, conteudo.concurso.ritmo.palavras_por_minuto),
    async salvar() {
      ctx.estado.atualizado = new Date().toISOString();
      if (!await store.gravar(ctx.estado)) toast('Não foi possível salvar no navegador. Exporte um backup.', 6000);
      await store.snapshot(ctx.estado);
    },
    ir(aba) { ctx.estado.ui.aba = aba; desenhar(ctx); },
    ler(ids, titulo, foco) { ctx.leitura = { ids, titulo, foco, volta: ctx.estado.ui.aba === 'leitor' ? 'painel' : ctx.estado.ui.aba }; ctx.ir('leitor'); }
  };
  ctx.indice = indiceUnidades(ctx.unidades);
  document.documentElement.dataset.theme = ctx.estado.ui.tema;
  $('#btnTheme').addEventListener('click', () => { ctx.estado.ui.tema = ctx.estado.ui.tema === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = ctx.estado.ui.tema; ctx.salvar(); });
  desenhar(ctx);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  window.__ANPD_READY__ = true;
}

function desenhar(ctx) {
  const c = ctx.dados.concurso;
  $('#chipProva').textContent = `Prova ${c.oficial ? '' : 'prevista '}em ${fmtBR(c.data_prova)} · ${diasEntre(hojeLocal(), c.data_prova)} dias`;
  $('#chipFase').textContent = `Fase ${fase(c, hojeLocal())}${c.oficial ? '' : ' · pré-edital'}`;
  const tabs = $('#tabs'); tabs.replaceChildren();
  for (const [id, rotulo] of ABAS) tabs.append(el('button', { class: ctx.estado.ui.aba === id ? 'on' : '', 'aria-current': ctx.estado.ui.aba === id ? 'page' : null, onclick: () => ctx.ir(id) }, rotulo));
  const main = $('#main'); main.replaceChildren();
  if (ctx.estado.ui.aba === 'leitor' && ctx.leitura) { leitor.render(ctx, main); return; }
  leitor.desligar();
  (ABAS.find(a => a[0] === ctx.estado.ui.aba) || ABAS[0])[2].render(ctx, main);
  main.focus({ preventScroll: true }); window.scrollTo(0, 0);
}

boot().catch(e => { window.__ANPD_BOOT_ERROR__ = e.message; $('#main').replaceChildren(el('section', { class: 'card' }, el('h2', {}, 'Falha ao iniciar'), el('p', {}, e.message))); });
