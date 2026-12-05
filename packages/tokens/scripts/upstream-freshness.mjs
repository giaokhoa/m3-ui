import { appendFile, readFile } from 'node:fs/promises';
import { material3Sources } from './sources.mjs';
import { evaluateReferenceFreshness, renderReferenceFreshnessSummary } from './reference-freshness.mjs';
import {
  freshnessExitCode,
  probeMaterialFreshness,
  renderFreshnessSummary,
} from './upstream-freshness-lib.mjs';

const githubToken = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
const headers = {
  accept: 'application/vnd.github+json',
  'user-agent': 'm3-ui-material-freshness',
  ...(githubToken ? { authorization: `Bearer ${githubToken}` } : {}),
};

const report = await probeMaterialFreshness({ sources: material3Sources, headers });
try {
  const [figmaEvidence, review] = await Promise.all([
    '../audit/figma-reference-evidence.json',
    '../audit/material-reference-review-2026-12-05.json',
  ].map(async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))));
  report.referenceEvidence = evaluateReferenceFreshness({
    observedAt: report.observedAt,
    sources: material3Sources,
    figmaEvidence,
    review,
  });
} catch (error) {
  report.referenceEvidence = {
    status: 'unavailable',
    error: error instanceof Error ? error.message : String(error),
    references: [],
  };
}
console.log(JSON.stringify(report, null, 2));

if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY,
    renderFreshnessSummary(report) + renderReferenceFreshnessSummary(report.referenceEvidence), 'utf8');
}

process.exitCode = freshnessExitCode(report);
