// Read-only comparison of m3-ui's public dynamic-color contract against a
// clean checkout of the exact upstream revision recorded in sources.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { material3Sources } from '../../tokens/scripts/sources.mjs';

const require = createRequire(new URL('../package.json', import.meta.url));
const checkout = process.argv[2];
if (!checkout) throw new Error('Usage: node packages/ui/scripts/audit-material-color.mjs <clean MCU checkout>');
const git = (...args) => execFileSync('git', ['-C', resolve(checkout), ...args], { encoding: 'utf8' }).trim();
const source = material3Sources.materialColorUtilities;
assert.equal(git('rev-parse', 'HEAD'), source.revision, 'Checkout must match the reviewed MCU pin');
assert.equal(git('status', '--porcelain', '--', 'typescript'), '', 'Upstream TypeScript must be unmodified');

const installedEntry = require.resolve('@material/material-color-utilities');
const installedPackage = JSON.parse(await readFile(join(dirname(installedEntry), 'package.json'), 'utf8'));
assert.equal(installedPackage.version, source.packageVersion, 'Installed MCU must match the reviewed package');
const dynamicSource = await readFile(new URL('../src/theme/dynamic.ts', import.meta.url), 'utf8');
const directory = await mkdtemp(join(tmpdir(), 'm3-color-audit-'));
try {
  const entry = join(directory, 'contract-entry.mjs');
  await writeFile(entry, [
    'export { createDynamicColorScheme } from ' + JSON.stringify(fileURLToPath(new URL('../src/theme/dynamic.ts', import.meta.url))) + ';',
    'export { DynamicScheme } from "@material/material-color-utilities";',
  ].join('\n'));
  const contracts = [];
  for (const [name, library] of [
    ['installed', installedEntry],
    ['upstream', join(resolve(checkout), 'typescript/index.ts')],
  ]) {
    const outDir = join(directory, name);
    await build({
      configFile: false,
      publicDir: false,
      logLevel: 'silent',
      resolve: { alias: { '@material/material-color-utilities': library } },
      build: {
        outDir,
        emptyOutDir: true,
        minify: false,
        target: 'es2022',
        lib: { entry, formats: ['es'], fileName: () => 'contract.mjs' },
      },
    });
    contracts.push(await import(pathToFileURL(join(outDir, 'contract.mjs')).href));
  }
  const [installed, upstream] = contracts;
  const seeds = [
    '#6750a4', '#ff0000', '#ffff00', '#0000ff', '#00ff00',
    '#ffffff', '#000000', '#00ffff', '#ff00ff', '#4285f4',
  ];
  const contrasts = [-1, -0.5, 0, 0.5, 1];
  const differences = [];
  let scenarios = 0;
  let comparisons = 0;
  let roleNames;
  for (const seed of seeds) {
    for (const mode of ['light', 'dark']) {
      for (const contrast of contrasts) {
        const expected = installed.createDynamicColorScheme(seed, mode, contrast);
        const actual = upstream.createDynamicColorScheme(seed, mode, contrast);
        const roles = Object.keys(expected).sort();
        assert.ok(roles.length > 0, 'The public color contract cannot be empty');
        roleNames ??= roles;
        assert.deepEqual(roles, roleNames, 'The public role set must stay constant across scenarios');
        assert.deepEqual(Object.keys(actual).sort(), roles, 'Upstream must provide every public role');
        scenarios++;
        for (const role of roles) {
          comparisons++;
          if (expected[role] !== actual[role]) {
            differences.push({ seed, mode, contrast, role, installed: expected[role], upstream: actual[role] });
          }
        }
      }
    }
  }
  console.log(JSON.stringify({
    observedAt: new Date().toISOString(),
    contract: 'createDynamicColorScheme(sourceColor, mode, contrastLevel)',
    dynamicSourceSha256: createHash('sha256').update(dynamicSource).digest('hex'),
    installedVersion: installedPackage.version,
    upstreamRevision: source.revision,
    defaultSpec: {
      installed: installed.DynamicScheme.DEFAULT_SPEC_VERSION,
      upstream: upstream.DynamicScheme.DEFAULT_SPEC_VERSION,
    },
    seeds, contrasts, roleNames, scenarios, comparisons, differences,
    scope: 'Current three-argument SchemeTonalSpot defaults only; other variants, quantization, 2025/2026 specs and watch platforms are outside this contract.',
  }, null, 2));
  process.exitCode = differences.length === 0 ? 0 : 1;
} finally {
  await rm(directory, { recursive: true, force: true });
}
