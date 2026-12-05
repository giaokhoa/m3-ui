import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const oldComposeRevision = '059f5aff7b57aa6dc164065e53c55934bec4ee22';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'm3-drift-registry-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await cp(new URL('tokens/', root), join(directory, 'tokens'), { recursive: true });
  for (const file of ['audit-drift-registry.mjs', 'dtcg.mjs', 'sources.mjs']) {
    await cp(new URL(`scripts/${file}`, root), join(directory, 'scripts', file));
  }
  for (const file of await readdir(new URL('audit/', root))) {
    if (file.endsWith('-drift.json') || ['historical-drift-manifests.json', 'typography-tracking-reference-evidence.json'].includes(file)) {
      await cp(new URL(`audit/${file}`, root), join(directory, 'audit', file));
    }
  }
  return directory;
}

function audit(directory) {
  const result = spawnSync(process.execPath, [join(directory, 'scripts/audit-drift-registry.mjs'), '--require-complete'], { encoding: 'utf8' });
  assert.equal(result.error, undefined);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('the strict drift audit accepts reviewed historical manifests without repinning their observations', async (t) => {
  const result = audit(await fixture(t));
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /"historicalManifests": 7/);
  assert.match(result.output, /"activeManifests": 5/);
  assert.match(result.output, /"revisionMismatches": 0/);
});

test('historical acceptance is bound to the reviewed bytes', async (t) => {
  const directory = await fixture(t);
  const path = join(directory, 'audit/material-web-switch-drift.json');
  await writeFile(path, `${await readFile(path, 'utf8')}\n`);
  const result = audit(directory);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /historical manifest checksum differs/);
});

test('an unregistered stale manifest still fails the strict audit', async (t) => {
  const directory = await fixture(t);
  await writeFile(join(directory, 'audit/unreviewed-drift.json'), JSON.stringify({ source: { composeRevision: oldComposeRevision } }));
  const result = audit(directory);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /unreviewed-drift\.json/);
  assert.match(result.output, /"revisionMismatches": 1/);
});

test('active observations remain bound to the current source registry', async (t) => {
  const directory = await fixture(t);
  const path = join(directory, 'audit/foundation-drift.json');
  const document = JSON.parse(await readFile(path, 'utf8'));
  document.sources.compose.revision = oldComposeRevision;
  await writeFile(path, JSON.stringify(document));
  const result = audit(directory);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /foundation-drift\.json/);
  assert.match(result.output, /"revisionMismatches": 1/);
});

test('deleting a registered historical manifest fails instead of reducing coverage', async (t) => {
  const directory = await fixture(t);
  await unlink(join(directory, 'audit/material-web-switch-drift.json'));
  const result = audit(directory);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /registered historical manifest is missing/);
});
