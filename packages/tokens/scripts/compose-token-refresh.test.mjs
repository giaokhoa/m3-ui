import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { material3Sources } from './sources.mjs';
import { loadComposeCoverage } from './compose-coverage-model.mjs';
import { readCanonicalDirectory, resolveTokenValues, validateCanonical } from './dtcg.mjs';

const auditRoot = new URL('../audit/', import.meta.url);
const review = JSON.parse(await readFile(new URL('compose-token-refresh-2026-12-05.json', auditRoot), 'utf8'));
const observations = JSON.parse(await readFile(new URL('compose-token-new-file-expectations-2026-12-05.json', auditRoot), 'utf8'));
const expectedAdded = [
  'ExtendedFabPrimaryContainerTokens.kt', 'ExtendedFabSecondaryContainerTokens.kt',
  'FabMenuPrimaryContainerTokens.kt', 'FabMenuSecondaryContainerTokens.kt', 'FabMenuTertiaryContainerTokens.kt',
  'FabPrimaryTokens.kt', 'FabSecondaryTokens.kt', 'FabTertiaryTokens.kt', 'FloatingToolbarFabTokens.kt',
  'MeasurementTokens.kt', 'StandardIconButtonTokens.kt', 'StandardToolbarTokens.kt', 'VibrantToolbarTokens.kt',
];

test('the December review accounts for every exact source file without claiming declaration parity', async () => {
  const coverage = await loadComposeCoverage();
  assert.equal(review.revision, material3Sources.compose.revision);
  assert.equal(review.buildInput, false);
  assert.equal(review.method.declarationParityClaim, false);
  assert.deepEqual(review.files.map((entry) => entry.file), [...coverage.inventory.foundation, ...coverage.inventory.components].sort());
  assert.deepEqual(coverage.counts, { all: 132, reconciled: 131, excluded: 1, pending: 0 });
  assert.deepEqual(review.files.filter((entry) => entry.change === 'added').map((entry) => entry.file), expectedAdded);
  assert.equal(review.files.filter((entry) => entry.change === 'renamed').length, 7);
  assert.equal(review.removed.length, 1);
  assert.equal(review.removed[0].file, 'TonalButtonTokens.kt');
  assert.equal(review.removed[0].replacement, 'FilledTonalButtonTokens.kt');
  assert.deepEqual(review.generationCounts, { '24.1.2': 3, '41.1.19': 123, v0_161: 1, v0_210: 5 });
  for (const entry of review.files) {
    assert.match(entry.sha256, /^[0-9a-f]{64}$/);
    assert.ok(entry.disposition && entry.reason && entry.coverageFamily, entry.file);
    assert.ok(['reconciled', 'excluded'].includes(entry.coverageStatus), entry.file);
  }
});

test('all 166 declarations in the 12 added component files already have equivalent canonical semantics', async () => {
  assert.equal(observations.revision, material3Sources.compose.revision);
  assert.equal(observations.buildInput, false);
  assert.equal(observations.comparisons.length, 166);
  assert.deepEqual([...new Set(observations.comparisons.map((entry) => entry.file))].sort(), expectedAdded.filter((name) => name !== 'MeasurementTokens.kt'));
  const validation = validateCanonical(await readCanonicalDirectory(fileURLToPath(new URL('../tokens/', import.meta.url))));
  assert.deepEqual(validation.errors, []);
  const values = resolveTokenValues(validation.tokens);
  for (const entry of observations.comparisons) {
    let actual = values.get(entry.canonical);
    const color = typeof actual === 'string' ? actual.match(/^var\(--([a-z0-9-]+)\)$/) : null;
    if (color) actual = color[1].replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
    assert.equal(actual, entry.expected, `${entry.file}#${entry.token} -> ${entry.canonical}`);
  }
});

test('the re-pin preserves historical evidence byte for byte', async () => {
  assert.deepEqual(review.historicalEvidence.unchangedFiles, {
    'material-upstream-repin-review.json': '9d09ce783d18c6556486546ed4b390cb433c20de6107fe05931d4006e62e9396',
    'material-upstream-repin-review-2026-09-11.json': '0d332737208b1c9f5f523873309f9d076936429f5eea0915cb2a210c1eeb2e2b',
    'typography-normative-review.json': '8bee516a5a533e77c00a6e3f25071fb4a5419f60aabc7c5918eda860848dad56',
  });
  for (const [file, expected] of Object.entries(review.historicalEvidence.unchangedFiles)) {
    assert.equal(createHash('sha256').update(await readFile(new URL(file, auditRoot))).digest('hex'), expected, file);
  }
});
