import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { material3Sources } from './sources.mjs';

const auditRoot = new URL('../audit/', import.meta.url);
const historicalBytes = await readFile(new URL('typography-normative-review.json', auditRoot));
const historical = JSON.parse(historicalBytes);
const resolution = JSON.parse(await readFile(new URL('typography-resolution-2026-12-05.json', auditRoot), 'utf8'));
const drift = JSON.parse(await readFile(new URL('foundation-drift.json', auditRoot), 'utf8'));
const canonical = JSON.parse(await readFile(new URL('../tokens/core/typography.json', import.meta.url), 'utf8'));
const tracking = (role) => canonical.typography[role].letterSpacing.$value.value;
const weight = (role) => {
  const alias = canonical.typography[role].fontWeight.$value.match(/^\{typeface\.weight\.([A-Za-z]+)\}$/)?.[1];
  assert.ok(alias, `${role} must retain its canonical typeface alias`);
  return canonical.typeface.weight[alias].$value;
};

test('the September normative review remains an immutable historical decision', () => {
  assert.equal(createHash('sha256').update(historicalBytes).digest('hex'), '8bee516a5a533e77c00a6e3f25071fb4a5419f60aabc7c5918eda860848dad56');
  assert.equal(historical.issue, 338);
  assert.equal(historical.sources.compose.revision, '059f5aff7b57aa6dc164065e53c55934bec4ee22');
  assert.equal(historical.normative.retrievalResult, 'javascript-shell-no-text-verifiable-token-values');
  assert.equal(historical.baseline.disposition, 'insufficient-normative-evidence');
  assert.equal(historical.baseline.canonicalChange, false);
  assert.equal(historical.decision.majorityVoteUsed, false);
});

test('the December resolution distinguishes direct guidance from resource-embedded numeric tables', () => {
  assert.equal(resolution.issue, 480);
  assert.equal(resolution.buildInput, false);
  assert.equal(resolution.sources.compose.revision, material3Sources.compose.revision);
  assert.equal(resolution.sources.compose.revisionAt, material3Sources.compose.revisionAt);
  assert.equal(resolution.sources.compose.generatedVersion, '41.1.19');
  assert.equal(resolution.sources.compose.fixRevision, 'ac364f3c7f575c0e10f089b254a8eedb5b7d705a');
  assert.equal(resolution.normative.retrievalResult, 'official-guidance-retrieved-numeric-tables-resource-embedded');
  assert.equal(new URL(resolution.normative.contentUrl).origin, 'https://m3.material.io');
  assert.match(resolution.normative.contentSha256, /^[0-9a-f]{64}$/);
  assert.equal(resolution.normative.thirdPartyValuesAcceptedAsNormative, false);
  assert.equal(resolution.decision.majorityVoteUsed, false);
  assert.equal(resolution.decision.upstreamCopiedIntoCanonical, false);
});

test('the official rounding correction changes exactly the three reviewed baseline tracking values', () => {
  assert.deepEqual(resolution.baseline.changes, [
    { role: 'displayLarge', from: -0.2, to: -0.25 },
    { role: 'titleMedium', from: 0.2, to: 0.15 },
    { role: 'bodyMedium', from: 0.2, to: 0.25 },
  ]);
  for (const { role, from, to } of resolution.baseline.changes) {
    assert.equal(historical.baseline.differences[role].canonical, from);
    assert.equal(tracking(role), to);
    assert.equal(drift.typography.compose.baselineTracking[role], to);
  }
  assert.equal(drift.typography.drift.some((entry) => entry.id === resolution.baseline.driftId), false);
  assert.equal(drift.typography.resolvedDrift.find((entry) => entry.id === resolution.baseline.driftId)?.resolution, 'typography-resolution-2026-12-05.json');
});

test('corrected emphasized tracking does not erase the remaining emphasized weight discrepancy', () => {
  assert.equal(tracking('displayLargeEmphasized'), -0.25);
  assert.equal(tracking('bodyLargeEmphasized'), 0.5);
  assert.deepEqual(drift.typography.compose.resolvedEmphasizedTracking, { bodyLargeTracking: 0.5, displayLargeTracking: -0.25 });
  assert.equal(resolution.emphasized.canonicalChange, false);
  assert.equal(resolution.emphasized.composeBlockMarkedTodo, true);
  const remaining = resolution.emphasized.remainingDifferences;
  assert.equal(remaining.composeWeight, 700);
  assert.equal(remaining.canonicalWeight, 600);
  for (const role of remaining.roles) assert.equal(weight(role), 600, role);
  assert.deepEqual(drift.typography.compose.knownEmphasizedDrift, { labelWeight: 700, titleMediumSmallWeight: 700 });
  assert.equal(drift.typography.drift.find((entry) => entry.id === historical.emphasized.driftId)?.classification, 'source-drift');
});
