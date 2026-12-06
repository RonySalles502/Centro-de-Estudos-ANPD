// tests/backup.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEnvelope, abrirEnvelope } from '../pwa/src/js/backup.js';
import { novoEstado } from '../pwa/src/js/state.js';
import { namespaces } from '../pwa/src/js/config.js';

const ns = namespaces('anpd');
test('envelope ida e volta preserva o estado', async () => {
  const s = novoEstado('anpd', '2026-12-06T00:00:00.000Z');
  s.diag['LGPD-02'] = { auto: 2 };
  const env = await criarEnvelope(s, ns, '0.1.0', '2026-12-06T01:00:00.000Z');
  assert.equal(env.format, 'centro-estudos-anpd-backup');
  assert.deepEqual(await abrirEnvelope(JSON.parse(JSON.stringify(env)), ns, 'anpd'), s);
});
test('envelope adulterado é rejeitado', async () => {
  const env = await criarEnvelope(novoEstado('anpd', '2026-12-06T00:00:00.000Z'), ns, '0.1.0', '2026-12-06T01:00:00.000Z');
  env.state.diag.X = { auto: 3 };
  await assert.rejects(() => abrirEnvelope(env, ns, 'anpd'), /alterado/);
});
test('backup de outro aplicativo é rejeitado', async () => {
  await assert.rejects(() => abrirEnvelope({ format: 'centro-estudos-dpern-backup' }, ns, 'anpd'), /não é um backup/);
});
