import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateReferenceFreshness } from './reference-freshness.mjs';

const fixture = {
  observedAt: '2026-12-05T06:00:00Z',
  sources: {
    spec: { name: 'Material Design 3', retrievedAt: '2026-12-05' },
    figma: { name: 'Material 3 Design Kit', version: '1.25' },
  },
  figmaEvidence: { source: { version: '1.25', verifiedAt: '2026-08-23' } },
  review: {
    reviewedAt: '2026-12-05',
    normative: { status: 'reviewed', reason: 'Published textual guidance retrieved and reviewed.' },
    figma: { status: 'unavailable', reason: 'Official community page returned HTTP 403.' },
  },
};

test('a failed latest-version check cannot refresh an older verified Figma snapshot', () => {
  const result = evaluateReferenceFreshness(fixture);
  assert.equal(result.status, 'attention-required');
  assert.deepEqual(result.references.map(({ id, status, lastVerifiedAt, ageDays, overdue }) =>
    ({ id, status, lastVerifiedAt, ageDays, overdue })), [
    { id: 'spec', status: 'reviewed', lastVerifiedAt: '2026-12-05', ageDays: 0, overdue: false },
    { id: 'figma', status: 'unverified', lastVerifiedAt: '2026-08-23', ageDays: 104, overdue: true },
  ]);
  assert.equal(result.references[1].latestAttemptAt, '2026-12-05');
  assert.equal(result.references[1].pinnedVersion, '1.25');
  assert.match(result.references[1].reason, /403/);
});

test('successful reviews become overdue after ninety days without changing their evidence dates', () => {
  const input = structuredClone(fixture);
  input.review.figma = { status: 'reviewed', reason: 'The pinned kit was verified.' };
  input.figmaEvidence.source.verifiedAt = '2026-12-05';
  assert.equal(evaluateReferenceFreshness(input).status, 'current');

  input.observedAt = '2027-03-05T00:00:00Z';
  assert.equal(evaluateReferenceFreshness(input).references[0].status, 'reviewed');
  input.observedAt = '2027-03-06T00:00:00Z';
  const result = evaluateReferenceFreshness(input);
  assert.equal(result.status, 'attention-required');
  for (const reference of result.references) {
    assert.equal(reference.status, 'overdue');
    assert.equal(reference.ageDays, 91);
    assert.equal(reference.lastVerifiedAt, '2026-12-05');
  }
});

test('missing, impossible and future review dates cannot produce a current reference', () => {
  for (const value of [undefined, '2026-02-30', '2026-12-06']) {
    const input = structuredClone(fixture);
    input.sources.spec.retrievedAt = value;
    const result = evaluateReferenceFreshness(input);
    assert.equal(result.status, 'attention-required');
    assert.equal(result.references[0].status, 'invalid');
    assert.equal(result.references[0].ageDays, null);
  }
  const input = structuredClone(fixture);
  delete input.review;
  assert.equal(evaluateReferenceFreshness(input).references[0].status, 'invalid');
});

test('changing a pinned kit version cannot reuse verification of a different snapshot', () => {
  const input = structuredClone(fixture);
  input.figmaEvidence.source.verifiedAt = '2026-12-05';
  input.review.figma = { status: 'reviewed', reason: 'The previous kit was verified.' };
  input.sources.figma.version = '1.26';
  const result = evaluateReferenceFreshness(input);
  assert.equal(result.status, 'attention-required');
  assert.equal(result.references[1].status, 'unverified');
  assert.equal(result.references[1].verifiedVersion, '1.25');
  assert.match(result.references[1].reason, /1\.26.*1\.25/);
});
