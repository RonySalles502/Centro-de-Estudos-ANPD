// tests/build.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { varrerIsolamento, canonical, build } from '../pwa/build.mjs';

test('varrerIsolamento acusa referências à DPE', () => {
  const v = varrerIsolamento([{ nome: 'a.js', texto: "const IDB='dpern_local'" }, { nome: 'b.js', texto: 'ok' }]);
  assert.deepEqual(v, ['a.js: referência proibida "dpern"']);
});
test('canonical ordena chaves recursivamente', () => {
  assert.equal(canonical({ b: 1, a: { d: 2, c: [3, { f: 1, e: 0 }] } }), '{"a":{"c":[3,{"e":0,"f":1}],"d":2},"b":1}');
});
test('build gera pacote íntegro com sw restrito ao prefixo', async () => {
  const src = fileURLToPath(new URL('../pwa/src/', import.meta.url));
  const dist = mkdtempSync(join(tmpdir(), 'anpd-dist-'));
  const r = await build({ src, dist, appVersion: '0.0.0-test' });
  const man = JSON.parse(readFileSync(join(dist, 'content', 'manifest.json'), 'utf8'));
  assert.equal(man.core.file, r.coreFile);
  const core = readFileSync(join(dist, 'content', r.coreFile), 'utf8');
  const { createHash } = await import('node:crypto');
  assert.equal(createHash('sha256').update(core).digest('hex'), man.core.sha256);
  const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
  assert.ok(sw.includes('"anpd-"') && !sw.includes('__CACHE_PREFIX__') && !sw.includes('__APP_VERSION__'));
  for (const f of ['index.html', '404.html', 'styles.css', 'js/app.js', 'manifest.webmanifest', '_headers']) assert.ok(existsSync(join(dist, f)), f);
});
