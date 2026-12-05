import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from '@typescript/typescript6';
import { createServer } from 'vite';
import { publicSurfaces } from './public-surfaces.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  await readFile(resolve(packageRoot, 'package.json'), 'utf8'),
);

test('public barrels and the package map are current explicit allowlists', async () => {
  execFileSync(
    process.execPath,
    ['scripts/generate-public-exports.mjs', '--check'],
    { cwd: packageRoot },
  );
  for (const surface of publicSurfaces) {
    const source = await readFile(resolve(packageRoot, surface.source), 'utf8');
    assert.doesNotMatch(source, /export\s+\*/, surface.subpath);
    assert.equal(
      manifest.exports[surface.subpath].import,
      './dist/' + surface.output + '.js',
    );
  }
});

test('built runtime and declaration exports match every public allowlist', async (t) => {
  const server = await createServer({
    configFile: false,
    root: packageRoot,
    server: { middlewareMode: true, ws: false },
    ssr: { noExternal: ['@material/material-color-utilities'] },
  });
  t.after(() => server.close());
  const declarationFiles = publicSurfaces.map((surface) =>
    resolve(packageRoot, manifest.exports[surface.subpath].types),
  );
  const program = ts.createProgram(declarationFiles, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: false,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(
    diagnostics.length,
    0,
    ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (file) => file,
      getCurrentDirectory: () => packageRoot,
      getNewLine: () => '\n',
    }),
  );
  const checker = program.getTypeChecker();
  for (const [index, surface] of publicSurfaces.entries()) {
    const runtime = await server.ssrLoadModule(
      '/dist/' + surface.output + '.js',
    );
    const expectedValues = surface.symbols
      .filter((symbol) => !symbol.typeOnly)
      .map((symbol) => symbol.name)
      .sort();
    assert.deepEqual(
      Object.keys(runtime).sort(),
      expectedValues,
      surface.subpath + ' runtime',
    );
    const file = program.getSourceFile(declarationFiles[index]);
    const module = checker.getSymbolAtLocation(file);
    const declarations = checker
      .getExportsOfModule(module)
      .map((symbol) => symbol.name)
      .sort();
    assert.deepEqual(
      declarations,
      surface.symbols.map((symbol) => symbol.name).sort(),
      surface.subpath + ' declarations',
    );
  }
});

test('common, advanced, experimental, and selective callers have intentional entrypoints', () => {
  const names = (path) =>
    new Set(
      publicSurfaces
        .find((surface) => surface.subpath === path)
        .symbols.map((symbol) => symbol.name),
    );
  assert.ok(names('./layout').has('useListDetail'));
  assert.ok(names('./layout').has('ListDetailPaneScaffold'));
  assert.equal(names('.').has('MutableThreePaneScaffoldState'), false);
  assert.equal(
    names('./layout').has('createListDetailPaneScaffoldNavigator'),
    false,
  );
  assert.ok(names('./layout/core').has('MutableThreePaneScaffoldState'));
  assert.ok(
    names('./layout/core').has('createListDetailPaneScaffoldNavigator'),
  );
  assert.ok(names('./layout/advanced').has('NavigableListDetailPaneScaffold'));
  assert.equal(names('.').has('useContainerAdaptiveInfo'), false);
  assert.ok(names('./experimental').has('useContainerAdaptiveInfo'));
  assert.ok(names('./navigation-bar').has('NavigationBarLink'));
  assert.ok(names('./navigation-bar').has('NavigationPanel'));
  assert.ok(names('./wide-navigation-rail').has('WideNavigationRailLink'));
  assert.ok(names('./navigation-drawer').has('NavigationDrawerLink'));
});
