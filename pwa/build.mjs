// pwa/build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validarConcurso, namespaces } from './src/js/config.js';
import { validarPrograma, validarQuestoes, validarLeituras } from './src/js/content.js';

export const APP_VERSION = '0.3.0';
const PROIBIDOS = [/dpern/i];
const TEXTO = /\.(js|html|css|json|webmanifest|svg|txt)$|_headers$/;

export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

export function varrerIsolamento(arquivos) {
  const out = [];
  for (const a of arquivos) for (const re of PROIBIDOS) if (re.test(a.texto)) out.push(`${a.nome}: referência proibida "${re.source}"`);
  return out;
}

function listar(dir) {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? listar(p) : [p]; });
}

export async function build({ src, dist, appVersion = APP_VERSION }) {
  const ler = p => JSON.parse(readFileSync(join(src, p), 'utf8'));
  const concurso = ler('concurso.json');
  const programa = ler('program.json');
  const leituras = ler('leituras.json');
  const dirQ = join(src, 'questoes');
  const questoes = readdirSync(dirQ).filter(n => n.endsWith('.json')).sort().flatMap(n => JSON.parse(readFileSync(join(dirQ, n), 'utf8')));
  const arquivos = listar(src).filter(p => TEXTO.test(p)).map(p => ({ nome: relative(src, p), texto: readFileSync(p, 'utf8') }));
  const erros = [
    ...validarConcurso(concurso),
    ...(validarConcurso(concurso).length ? [] : validarLeituras(leituras, concurso)),
    ...(validarConcurso(concurso).length ? [] : validarPrograma(programa, concurso, leituras)),
    ...(validarConcurso(concurso).length ? [] : validarQuestoes(questoes, programa, concurso)),
    ...varrerIsolamento(arquivos)
  ];
  if (erros.length) throw new Error(`Build recusado:\n- ${erros.join('\n- ')}`);

  const ns = namespaces(concurso.instancia);
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, 'content'), { recursive: true });
  const core = canonical({ concurso, programa, questoes, leituras });
  const sha = createHash('sha256').update(core).digest('hex');
  const coreFile = `core-${sha.slice(0, 12)}.json`;
  writeFileSync(join(dist, 'content', coreFile), core);

  const estaticos = ['styles.css', 'manifest.webmanifest', 'icon.svg', '_headers'];
  const js = listar(join(src, 'js')).map(p => relative(src, p).split('\\').join('/'));
  const fingerprint = createHash('sha256');
  for (const f of ['shell.html', 'sw.js', ...estaticos, ...js]) fingerprint.update(readFileSync(join(src, f)));
  const buildVersion = `${appVersion}-${fingerprint.digest('hex').slice(0, 10)}`;

  copyFileSync(join(src, 'shell.html'), join(dist, 'index.html'));
  copyFileSync(join(src, 'shell.html'), join(dist, '404.html'));
  for (const f of [...estaticos, ...js]) { mkdirSync(dirname(join(dist, f)), { recursive: true }); copyFileSync(join(src, f), join(dist, f)); }
  const lista = ['./', './index.html', ...['styles.css', 'manifest.webmanifest', 'icon.svg', ...js].map(f => `./${f}`)];
  const sw = readFileSync(join(src, 'sw.js'), 'utf8')
    .replace('__APP_VERSION__', buildVersion).replace('__CACHE_PREFIX__', ns.prefixoCache).replace('__STATIC_LIST__', JSON.stringify(lista));
  writeFileSync(join(dist, 'sw.js'), sw);
  const manifest = { appVersion, buildVersion, generatedAt: new Date().toISOString(), core: { file: coreFile, sha256: sha } };
  writeFileSync(join(dist, 'content', 'manifest.json'), JSON.stringify(manifest));

  const publicados = listar(dist).filter(p => TEXTO.test(p)).map(p => ({ nome: relative(dist, p), texto: readFileSync(p, 'utf8') }));
  const vazamentos = varrerIsolamento(publicados);
  if (vazamentos.length) throw new Error(`Isolamento violado no pacote:\n- ${vazamentos.join('\n- ')}`);
  return { coreFile, buildVersion, questoes: questoes.length, topicos: programa.topicos.length, palavras: leituras.reduce((t, n) => t + n.artigos.reduce((u, a) => u + a.palavras, 0), 0) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const here = dirname(fileURLToPath(import.meta.url));
  build({ src: join(here, 'src'), dist: join(here, 'dist') })
    .then(r => console.log(`Build ${r.buildVersion}: ${r.topicos} tópicos, ${r.questoes} questões, ${r.palavras} palavras de leitura, ${r.coreFile}`))
    .catch(e => { console.error(e.message); process.exit(1); });
}
