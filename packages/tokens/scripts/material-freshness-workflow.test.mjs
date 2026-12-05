import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
    for (const file of ['sources.mjs', 'upstream-freshness-lib.mjs', 'upstream-freshness.mjs']) {
      await copyFile(new URL(file, import.meta.url), join(directory, file));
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
    const result = spawnSync(process.execPath, [
      '--import', join(directory, 'network-fixture.mjs'),
      join(directory, 'upstream-freshness.mjs'),
    ], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_TOKEN: '', GH_TOKEN: '', GITHUB_STEP_SUMMARY: summaryPath },
      timeout: 10000,
    });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.newerUpstream, 0);
    assert.equal(report.summary.unavailable, 0);
    assert.equal(report.configurationError, null);
    assert.ok(report.scopes.some((scope) => scope.id === 'compose:core'));
    assert.match(await readFile(summaryPath, 'utf8'), /Outcome:\*\* `current`/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
