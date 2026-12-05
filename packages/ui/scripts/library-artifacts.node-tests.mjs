import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';
import { componentCatalog } from './component-catalog.mjs';
import { libraryEntries, serverEntryNames } from './library-entries.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(resolve(packageRoot, 'package.json'), 'utf8'));

test('every selective public family has built JS, declarations, and a stylesheet', async () => {
  for (const [name, entry] of Object.entries(componentCatalog)) {
    const exported = manifest.exports[`./${name}`];
    assert.equal(exported?.import, `./dist/entries/${name}.js`);
    assert.equal(exported?.types, entry.module.replace(/^src\//, './dist/').replace(/\.tsx?$/, '.d.ts'));
    await Promise.all([exported.import, exported.types, `dist/styles/${name}.css`]
      .map((file) => access(resolve(packageRoot, file))));
    const styles = await readFile(resolve(packageRoot, `dist/styles/${name}.css`), 'utf8');
    assert.ok(styles.includes(`/* ${entry.style} */`), `${name} has its actual component stylesheet`);
  }
  const timeStyles = await readFile(resolve(packageRoot, 'dist/styles/time-picker.css'), 'utf8');
  assert.ok(timeStyles.includes('.scroll-field'), 'TimeScroll ships its ScrollField dependency');
});

test('published client entries preserve the RSC directive and pure entries stay server callable', async (t) => {
  for (const name of Object.keys(libraryEntries)) {
    const source = await readFile(resolve(packageRoot, `dist/${name}.js`), 'utf8');
    assert.equal(/^['"]use client['"];/.test(source), !serverEntryNames.has(name), name);
  }
  const server = await createServer({ configFile: false, root: packageRoot, server: { middlewareMode: true }, ssr: { noExternal: ['@material/material-color-utilities'] } });
  t.after(() => server.close());
  const core = await server.ssrLoadModule('/dist/core.js');
  assert.equal(typeof core.getBaselineColorScheme('light').primary, 'string');
  const layout = await import('../dist/layout-core.js');
  assert.equal(typeof layout.calculateWindowAdaptiveInfo, 'function');
  assert.equal('ThemeProvider' in core, false);
  assert.equal('useWindowAdaptiveInfo' in layout, false);
});

test('published JS never implicitly loads CSS through the root barrel', async () => {
  for (const file of await readdir(resolve(packageRoot, 'dist'), { recursive: true })) {
    if (!file.endsWith('.js')) continue;
    const code = await readFile(resolve(packageRoot, 'dist', file), 'utf8');
    assert.doesNotMatch(code, /(?:from\s*|import\s*)['"][^'"]+\.css['"]/, file);
  }
});

test('a selective Button bundle has no color generator or unrelated component code/styles', async (t) => {
  const fixture = await mkdtemp(join(tmpdir(), 'm3-ui-selective-button-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const entry = join(fixture, 'entry.js');
  await writeFile(entry, `export { Button } from ${JSON.stringify(resolve(packageRoot, 'dist/entries/button.js'))};\n`);
  const moduleIds = new Set();
  await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [{ name: 'record-consumer-modules', transform(_code, id) { moduleIds.add(id); } }],
    build: { write: false, lib: { entry, formats: ['es'] }, rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] } },
  });
  assert.ok([...moduleIds].some((id) => /Button-/.test(id)), 'fixture really consumes Button');
  assert.deepEqual([...moduleIds].filter((id) =>
    /material-color-utilities|ThemeProvider-|(?:DatePicker|TimePicker|ThreePaneScaffold)-|\.css(?:\?|$)/.test(id)), []);
});
