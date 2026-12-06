// pwa/e2e.mjs — exige servidor em PWA_URL (padrão http://127.0.0.1:8765/)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// Playwright não é dependência do projeto: usa a instalação local ou a global.
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const { chromium } = pw;
const url = process.env.PWA_URL || 'http://127.0.0.1:8765/';
const b = await chromium.launch(); const p = await b.newPage(); const erros = [];
p.on('pageerror', e => erros.push(e.message)); p.on('console', m => m.type() === 'error' && erros.push(m.text()));
const T = []; const ok = (n, c) => T.push([n, !!c]);
await p.goto(url); await p.waitForFunction(() => window.__ANPD_READY__ || window.__ANPD_BOOT_ERROR__);
ok('boot sem erro', !(await p.evaluate(() => window.__ANPD_BOOT_ERROR__)));
ok('5 abas', (await p.$$('#tabs button')).length === 5);
for (const aba of ['Diagnóstico', 'Cronograma', 'Questões', 'Dados', 'Painel']) { await p.click(`#tabs button:text-is("${aba}")`); ok(`aba ${aba}`, (await p.$$('#main > *')).length > 0); }
await p.click('#tabs button:text-is("Diagnóstico")'); await p.selectOption('#main select >> nth=0', '0');
await p.reload(); await p.waitForFunction(() => window.__ANPD_READY__);
await p.click('#tabs button:text-is("Diagnóstico")');
ok('diagnóstico persiste após recarregar', (await p.$eval('#main select >> nth=0', s => s.value)) === '0');
await p.click('#tabs button:text-is("Cronograma")'); ok('cronograma com blocos', (await p.$$('.agenda > li')).length >= 2);
await p.click('.unidades .linklike >> nth=0'); await p.waitForSelector('.leitor .artigo');
ok('leitor abre com texto do artigo', (await p.$$('.leitor .disp')).length > 0);
await p.evaluate(() => { const d = document.querySelectorAll('.leitor .disp')[1]; const t = d.firstChild; const r = document.createRange(); r.setStart(t, 4); r.setEnd(t, 12); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
await p.waitForSelector('.marca-barra:not([hidden])'); await p.click('.marca-barra .grifo-conceito');
await p.waitForSelector('.leitor mark.c-conceito'); ok('grifo aplicado', (await p.$$('.leitor .disp mark.c-conceito')).length === 1);
await p.click('.artigo-acoes button:text-is("Marcar dúvida") >> nth=0'); await p.waitForSelector('.artigo-acoes button:text-is("Dúvida marcada")');
await p.click('.leitor-topo button'); ok('leitor volta ao cronograma', !!(await p.$('.agenda')));
ok('barra de grifo removida ao sair', (await p.$$('.marca-barra')).length === 0);
await p.reload(); await p.waitForFunction(() => window.__ANPD_READY__);
await p.click('#tabs button:text-is("Dados")'); ok('dúvida e grifo persistem', /1 grifo\(s\).*1 dúvida/.test(await p.textContent('#main')));
const temQ = await p.evaluate(() => fetch('./content/manifest.json').then(r => r.json()).then(m => fetch('./content/' + m.core.file)).then(r => r.json()).then(d => d.questoes.length));
if (temQ) {
  await p.click('#tabs button:text-is("Questões")'); await p.click('text=Iniciar sessão'); await p.click('button:text-is("Certo")'); await p.waitForSelector('.fundamento');
  ok('resposta mostra gabarito e fundamento', /Gabarito/.test(await p.textContent('#main')) && !!(await p.$('.fundamento a')));
}
ok('sem erros de console', erros.length === 0);
await b.close();
const falhas = T.filter(t => !t[1]); T.forEach(([n, c]) => console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`));
if (erros.length) console.log(erros.join('\n'));
process.exit(falhas.length ? 1 : 0);
