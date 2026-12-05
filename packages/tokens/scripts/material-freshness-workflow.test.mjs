import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const workflow = await readFile(
  new URL('../../../.github/workflows/material-freshness.yml', import.meta.url),
  'utf8',
);
const probeCommand = 'node packages/tokens/scripts/upstream-freshness.mjs';

test('Material freshness workflow is scheduled, manual, and read-only', () => {
  assert.match(workflow, /^on:\n  schedule:\n    - cron: '17 7 \* \* 1'\n  workflow_dispatch:\n/m);
  assert.match(workflow, /^permissions:\n  contents: read\n/m);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.doesNotMatch(workflow, /^\s+(pull_request|push):/m);
});

test('Material freshness runs directly in Node without invoking a package manager', () => {
  const commands = [...workflow.matchAll(/^\s+run: (.+)$/gm)].map((match) => match[1]);
  assert.deepEqual(commands, [probeCommand]);
  assert.doesNotMatch(workflow, /pnpm\/action-setup|pnpm |npm |yarn |corepack /);
  assert.match(workflow, /uses: actions\/checkout@[0-9a-f]{40}/i);
  assert.match(workflow, /uses: actions\/setup-node@[0-9a-f]{40}/i);
  assert.match(workflow, /node-version: 22/);
  assert.match(workflow, /timeout-minutes: 10/);
});

test('freshness CLI emits JSON and an Actions summary without node_modules', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'm3-freshness-cli-'));
  try {
    await mkdir(join(directory, 'scripts'));
    await mkdir(join(directory, 'audit'));
    for (const file of ['sources.mjs', 'upstream-freshness-lib.mjs', 'reference-freshness.mjs', 'upstream-freshness.mjs']) {
      await copyFile(new URL(file, import.meta.url), join(directory, 'scripts', file));
    }
    for (const file of ['figma-reference-evidence.json', 'material-reference-review-2026-12-05.json']) {
      await copyFile(new URL(`../audit/${file}`, import.meta.url), join(directory, 'audit', file));
    }
    await writeFile(join(directory, 'network-fixture.mjs'), `
      globalThis.fetch = async (url) => ({
        ok: true,
        async json() {
          return String(url).includes('/compare/')
            ? { status: 'behind' }
            : [{
                sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
                commit: { committer: { date: '2026-01-01T00:00:00Z' } },
              }];
        },
      });
    `);
    const summaryPath = join(directory, 'summary.md');
    const runProbe = () => spawnSync(process.execPath, [
      '--import', join(directory, 'network-fixture.mjs'),
      join(directory, 'scripts', 'upstream-freshness.mjs'),
    ], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_TOKEN: '', GH_TOKEN: '', GITHUB_STEP_SUMMARY: summaryPath },
      timeout: 10000,
    });
    const result = runProbe();
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.newerUpstream, 0);
    assert.equal(report.summary.unavailable, 0);
    assert.equal(report.configurationError, null);
    assert.ok(report.scopes.some((scope) => scope.id === 'compose:core'));
    assert.match(await readFile(summaryPath, 'utf8'), /Outcome:\*\* `current`/);
    assert.equal(report.referenceEvidence.status, 'attention-required');
    const figma = report.referenceEvidence.references.find(({ id }) => id === 'figma');
    assert.equal(figma.lastVerifiedAt, '2026-08-23');
    assert.match(figma.reason, /403/);
    assert.match(await readFile(summaryPath, 'utf8'), /Review outcome:\*\* `attention-required`/);

    await writeFile(join(directory, 'audit', 'material-reference-review-2026-12-05.json'), '{');
    const unavailable = runProbe();
    assert.equal(unavailable.status, 0, unavailable.stderr);
    assert.equal(JSON.parse(unavailable.stdout).referenceEvidence.status, 'unavailable');
    assert.match(await readFile(summaryPath, 'utf8'), /Review outcome:\*\* `unavailable`/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
