import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { material3Sources } from './sources.mjs';
import { parseAndroidXTokenFile } from './androidx/parser.mjs';
import { readCanonicalDirectory, resolveTokenValues, validateCanonical } from './dtcg.mjs';

// Read-only verification: upstream is never a compiler input or a canonical writer.
const source = material3Sources.compose;
const review = JSON.parse(await readFile(new URL('../audit/compose-token-refresh-2026-12-05.json', import.meta.url), 'utf8'));
const observations = JSON.parse(await readFile(new URL('../audit/compose-token-new-file-expectations-2026-12-05.json', import.meta.url), 'utf8'));
assert.equal(review.revision, source.revision, 'refresh review must match the current source pin');
assert.equal(observations.revision, source.revision, 'expectations must match the current source pin');
const bodies = new Map();
for (let offset = 0; offset < review.files.length; offset += 8) {
  await Promise.all(review.files.slice(offset, offset + 8).map(async (entry) => {
    const response = await fetch(`https://raw.githubusercontent.com/${source.repository}/${source.revision}/${source.tokenRoot}/${entry.file}`, { headers: { 'user-agent': 'm3-ui-compose-refresh-audit' } });
    if (!response.ok) throw new Error(`Failed to fetch ${entry.file}: ${response.status}`);
    const text = await response.text();
    assert.equal(createHash('sha256').update(text).digest('hex'), entry.sha256, `${entry.file}: reviewed source content changed`);
    bodies.set(entry.file, text);
  }));
}
const comparedFiles = [...new Set(observations.comparisons.map((entry) => entry.file))];
const parsed = new Map([...comparedFiles, 'MeasurementTokens.kt'].map((file) => [file, parseAndroidXTokenFile(bodies.get(file), file)]));
const validation = validateCanonical(await readCanonicalDirectory(fileURLToPath(new URL('../tokens/', import.meta.url))));
assert.deepEqual(validation.errors, [], 'canonical source must be valid');
const canonical = resolveTokenValues(validation.tokens);
for (const file of comparedFiles) {
  const declarations = observations.comparisons.filter((entry) => entry.file === file);
  assert.deepEqual(declarations.map((entry) => entry.token[0].toLowerCase() + entry.token.slice(1)).sort(), Object.keys(parsed.get(file).tokens).sort(), `${file}: every declaration needs a disposition`);
}
for (const entry of observations.comparisons) {
  const name = entry.token[0].toLowerCase() + entry.token.slice(1);
  let actual = parsed.get(entry.file).tokens[name];
  if (actual?.kind === 'ref' && actual.set === 'measurement') actual = parsed.get('MeasurementTokens.kt').tokens[actual.token];
  if (actual && typeof actual === 'object' && Object.hasOwn(actual, 'value')) actual = actual.value;
  assert.equal(actual, entry.expected, `${entry.file}#${entry.token}: independent source observation`);
  let web = canonical.get(entry.canonical);
  const color = typeof web === 'string' ? web.match(/^var\(--([a-z0-9-]+)\)$/) : null;
  if (color) web = color[1].replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
  assert.equal(web, entry.expected, `${entry.canonical}: canonical correspondence`);
}
console.log(`Compose refresh audit: verified=${bodies.size} source files; compared=${observations.comparisons.length} declarations in ${comparedFiles.length} added component files; MeasurementTokens explicitly excluded from the public scale`);
