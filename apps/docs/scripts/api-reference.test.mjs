import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  buildApiReferenceModel,
  defaultRepositoryRoot,
  requirePublicApiExport,
  stableApiReferenceJson,
} from './api-reference.mjs';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = defaultRepositoryRoot();

let cachedModel;
function model() {
  cachedModel ??= buildApiReferenceModel({ repoRoot });
  return cachedModel;
}

test('extracts only named exports reachable from intentional public entrypoints', () => {
  const api = model();
  const button = requirePublicApiExport(api, 'Button');

  assert.equal(button.name, 'Button');
  assert.ok(
    button.signatures.some((signature) => signature.startsWith('Button(')),
  );
  assert.ok(button.props.some((property) => property.name === 'startIcon'));
  assert.ok(button.props.some((property) => property.name === 'onPress'));
  assert.ok(api.exports.ButtonShapes);
  assert.equal(api.exports.ButtonStyleOptions, undefined);
});

test('missing or renamed exports fail loudly', () => {
  assert.throws(
    () => requirePublicApiExport(model(), 'DefinitelyNotAPublicExport'),
    /Unknown public @m3-ui\/ui export/,
  );
});

test('API output is deterministic and does not leak absolute workspace paths', () => {
  const first = stableApiReferenceJson(model());
  const second = stableApiReferenceJson(buildApiReferenceModel({ repoRoot }));

  assert.equal(first, second);
  assert.equal(first.includes(resolve(repoRoot)), false);
});

test('MDX fixture uses ApiReference without a page-local import', async () => {
  const fixture = await readFile(
    resolve(scriptDir, 'fixtures/api-reference.mdx'),
    'utf8',
  );

  assert.match(fixture, /<ApiReference name="Button" \/>/);
  assert.doesNotMatch(fixture, /^\s*import\s/m);
});

test('API references name the intended tier and import for common and advanced callers', () => {
  const api = model();
  assert.equal(api.schemaVersion, 2);
  assert.equal(api.exports.useListDetail.tier, 'stable');
  assert.equal(api.exports.useListDetail.importPath, '@m3-ui/ui/layout');
  assert.equal(api.exports.MutableThreePaneScaffoldState.tier, 'advanced');
  assert.equal(
    api.exports.MutableThreePaneScaffoldState.importPath,
    '@m3-ui/ui/layout/core',
  );
  assert.equal(
    api.exports.NavigableListDetailPaneScaffold.importPath,
    '@m3-ui/ui/layout/advanced',
  );
  assert.equal(api.exports.useContainerAdaptiveInfo.tier, 'experimental');
  assert.equal(
    api.exports.useContainerAdaptiveInfo.importPath,
    '@m3-ui/ui/experimental',
  );
  assert.equal(
    api.exports.getMaterialTypeCssProperties.importPath,
    '@m3-ui/ui/typography',
  );
  assert.equal(api.exports.ButtonProps.typeOnly, true);
  assert.equal(api.exports.Button.typeOnly, false);
  assert.ok(
    api.exports.NavigationBarLink.importPaths.includes(
      '@m3-ui/ui/navigation-bar',
    ),
  );
  assert.ok(
    api.entrypoints.some(
      (entry) => entry.importPath === '@m3-ui/ui/layout/core' && entry.server,
    ),
  );
  assert.ok(
    api.entrypoints.some(
      (entry) =>
        entry.importPath === '@m3-ui/ui/layout/advanced' && !entry.server,
    ),
  );
});
