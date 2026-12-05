import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, copyFile, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { checkPackedBrowser } from './consumer-fixtures/browser.mjs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageNameFromSpecifier } from '../packages/ui/scripts/runtime-externals.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const browserChecks = process.argv.includes('--browser');

function run(command, args, options = {}) {
  console.log(`> ${command} ${args.join(' ')}`);
  execFileSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
    ...options,
  });
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

function assertNoWorkspaceProtocols(manifest) {
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const [name, range] of Object.entries(manifest[field] ?? {})) {
      assert.equal(
        typeof range === 'string' && range.startsWith('workspace:'),
        false,
        `${manifest.name} packed ${field}.${name} must not use ${range}`,
      );
    }
  }
}

function assertCssSideEffects(manifest) {
  assert.ok(
    Array.isArray(manifest.sideEffects) && manifest.sideEffects.includes('**/*.css'),
    `${manifest.name} packed manifest must preserve public CSS imports as side effects`,
  );
}

async function packPackage(packageDir, packDir) {
  const before = new Set(await readdir(packDir));
  run(pnpm, ['pack', '--pack-destination', packDir], { cwd: packageDir });
  const after = await readdir(packDir);
  const created = after.filter((name) => name.endsWith('.tgz') && !before.has(name));
  assert.equal(created.length, 1, `expected one tarball from ${packageDir}, got ${created.join(', ')}`);
  return join(packDir, created[0]);
}

async function unpackManifest(tarball, unpackRoot) {
  const target = join(unpackRoot, tarball.split('/').at(-1).replace(/\.tgz$/, ''));
  await mkdir(target, { recursive: true });
  run('tar', ['-xzf', tarball, '-C', target]);
  const packageRoot = join(target, 'package');
  const manifest = await readJson(join(packageRoot, 'package.json'));
  return { manifest, packageRoot };
}

async function assertFiles(root, paths) {
  for (const path of paths) {
    await access(join(root, path));
  }
}

async function listRelativeFiles(root) {
  return (await readdir(root, { recursive: true })).map((path) => path.replaceAll('\\', '/'));
}

function collectImportSpecifiers(source) {
  const specifiers = new Set();
  const patterns = [
    /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.add(match[1]);
  }

  return specifiers;
}

async function assertRuntimeDependenciesStayExternal(packageRoot, manifest) {
  const runtimeDependencies = new Set([
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.peerDependencies ?? {}),
  ]);
  const emittedPackages = new Set();

  for (const relativePath of await listRelativeFiles(join(packageRoot, 'dist'))) {
    if (!relativePath.endsWith('.js')) continue;
    const source = await readFile(join(packageRoot, 'dist', relativePath), 'utf8');
    for (const specifier of collectImportSpecifiers(source)) {
      if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('\0')) continue;
      const packageName = packageNameFromSpecifier(specifier);
      if (packageName) emittedPackages.add(packageName);
    }
  }

  for (const packageName of emittedPackages) {
    assert.ok(
      runtimeDependencies.has(packageName),
      `packed UI JS external import ${packageName} must be declared as a dependency or peer dependency`,
    );
  }
}

async function assertNoInternalTestDeclarations(root) {
  const leaked = (await listRelativeFiles(root))
    .filter((path) => /(?:^|\/)[^/]+\.(?:test|spec|stor(?:y|ies))\.d\.ts(?:\.map)?$/i.test(path))
    .sort();
  assert.deepEqual(
    leaked,
    [],
    `packed UI artifact must not contain internal test/spec/story declarations: ${leaked.join(', ')}`,
  );
}

async function assertNoDeclarationMaps(root) {
  const leaked = (await listRelativeFiles(root)).filter((path) => path.endsWith('.d.ts.map')).sort();
  assert.deepEqual(
    leaked,
    [],
    `packed UI artifact must not contain declaration maps without shipped source files: ${leaked.join(', ')}`,
  );
}

async function sha256(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

const tempRoot = await mkdtemp(join(tmpdir(), 'm3-ui-package-consumer-'));
const packDir = join(tempRoot, 'packs');
const unpackDir = join(tempRoot, 'unpacked');
const consumerDir = join(tempRoot, 'consumer');

try {
  await mkdir(packDir, { recursive: true });
  await mkdir(unpackDir, { recursive: true });
  await mkdir(consumerDir, { recursive: true });

  run(pnpm, ['exec', 'turbo', 'run', 'build', '--filter=@m3-ui/ui']);

  const tokensTarball = await packPackage(join(repoRoot, 'packages/tokens'), packDir);
  const uiTarball = await packPackage(join(repoRoot, 'packages/ui'), packDir);

  const tokensPacked = await unpackManifest(tokensTarball, unpackDir);
  const uiPacked = await unpackManifest(uiTarball, unpackDir);

  assert.equal(tokensPacked.manifest.name, '@m3-ui/tokens');
  assert.equal(uiPacked.manifest.name, '@m3-ui/ui');
  assert.equal(tokensPacked.manifest.license, 'Apache-2.0');
  assert.equal(uiPacked.manifest.license, 'Apache-2.0');
  assert.equal(tokensPacked.manifest.private, true, 'tokens must remain private in this readiness child');
  assert.equal(uiPacked.manifest.private, true, 'ui must remain private in this readiness child');
  assertNoWorkspaceProtocols(tokensPacked.manifest);
  assertNoWorkspaceProtocols(uiPacked.manifest);
  assertCssSideEffects(tokensPacked.manifest);
  assertCssSideEffects(uiPacked.manifest);
  assert.equal(
    uiPacked.manifest.dependencies?.['@m3-ui/tokens'],
    tokensPacked.manifest.version,
    'packed UI must depend on the packed tokens version rather than a workspace protocol',
  );

  await assertFiles(tokensPacked.packageRoot, [
    'LICENSE',
    'dist/generated/tokens.js',
    'dist/generated/tokens.d.ts',
    'dist/generated/theme.css',
  ]);
  await assertFiles(uiPacked.packageRoot, [
    'LICENSE',
    'dist/index.js',
    'dist/index.d.ts',
    'dist/layout.js',
    'dist/layout/index.d.ts',
    'dist/styles.css',
    'dist/styles/button.css',
  ]);
  const rootLicense = await readFile(join(repoRoot, 'LICENSE'), 'utf8');
  assert.equal(await readFile(join(tokensPacked.packageRoot, 'LICENSE'), 'utf8'), rootLicense);
  assert.equal(await readFile(join(uiPacked.packageRoot, 'LICENSE'), 'utf8'), rootLicense);
  await assertNoInternalTestDeclarations(uiPacked.packageRoot);
  await assertNoDeclarationMaps(uiPacked.packageRoot);
  await assertRuntimeDependenciesStayExternal(uiPacked.packageRoot, uiPacked.manifest);

  const react = await readJson(join(repoRoot, 'packages/ui/node_modules/react/package.json'));
  const reactDom = await readJson(join(repoRoot, 'packages/ui/node_modules/react-dom/package.json'));
  const reactTypes = await readJson(join(repoRoot, 'packages/ui/node_modules/@types/react/package.json'));
  const reactDomTypes = await readJson(join(repoRoot, 'packages/ui/node_modules/@types/react-dom/package.json'));
  const typescript = await readJson(join(repoRoot, 'node_modules/typescript/package.json'));
  const vite = await readJson(join(repoRoot, 'packages/ui/node_modules/vite/package.json'));
  const next = await readJson(join(repoRoot, 'apps/docs/node_modules/next/package.json'));
  const minimumReact = /^\^(\d+\.\d+\.\d+)$/.exec(uiPacked.manifest.peerDependencies.react)?.[1];
  assert.ok(minimumReact, 'the React support floor must be explicit');

  await writeFile(
    join(consumerDir, 'package.json'),
    `${JSON.stringify({
      name: 'm3-ui-external-consumer-smoke',
      private: true,
      type: 'module',
      dependencies: {
        '@m3-ui/tokens': `file:${tokensTarball}`,
        '@m3-ui/ui': `file:${uiTarball}`,
        react: react.version,
        'react-dom': reactDom.version,
      },
      devDependencies: {
        '@types/react': reactTypes.version,
        '@types/react-dom': reactDomTypes.version,
        typescript: typescript.version,
        vite: vite.version,
        next: next.version,
      },
    }, null, 2)}\n`,
  );

  run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false'], {
    cwd: consumerDir,
  });

  await writeFile(
    join(consumerDir, 'consumer.ts'),
    `import * as Tokens from '@m3-ui/tokens';\nimport * as UI from '@m3-ui/ui';\nimport * as Layout from '@m3-ui/ui/layout';\nimport '@m3-ui/tokens/theme.css';\nimport '@m3-ui/ui/styles.css';\nimport '@m3-ui/ui/styles/button.css';\n\nconsole.log(Object.keys(Tokens).length, Object.keys(UI).length, Object.keys(Layout).length);\n`,
  );
  await writeFile(
    join(consumerDir, 'index.html'),
    '<!doctype html><html><body><script type="module" src="/consumer.ts"></script></body></html>\n',
  );
  run(npm, ['exec', '--', 'vite', 'build'], { cwd: consumerDir });

  const selectiveEntries = Object.entries(uiPacked.manifest.exports)
    .filter(([name, target]) => name !== '.' && target.import && target.types);
  await writeFile(join(consumerDir, 'consumer-selective.tsx'), selectiveEntries.map(([name], index) =>
    `import * as Entry${index} from '@m3-ui/ui/${name.slice(2)}';\nconsole.log(Entry${index});`).join('\n'));

  await writeFile(
    join(consumerDir, 'tsconfig.json'),
    `${JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        noEmit: true,
        jsx: 'react-jsx',
        skipLibCheck: false,
      },
      include: ['consumer.ts', 'consumer-selective.tsx'],
    }, null, 2)}\n`,
  );
  run(npm, ['exec', '--', 'tsc', '-p', 'tsconfig.json'], { cwd: consumerDir });

  // Exercise installed tarballs, never workspace aliases, across the supported
  // runtime floor and the locked development version.
  await copyFile(join(repoRoot, 'scripts/consumer-fixtures/runner.mjs'), join(consumerDir, 'consumer-runner.mjs'));
  await copyFile(join(repoRoot, 'scripts/consumer-fixtures/runtime-probe.js'), join(consumerDir, 'runtime-probe.js'));
  await copyFile(join(repoRoot, 'scripts/consumer-fixtures/budgets.json'), join(consumerDir, 'consumer-budgets.json'));
  const nextDir = join(consumerDir, 'next-consumer');
  await mkdir(join(nextDir, 'app'), { recursive: true });
  await writeFile(join(nextDir, 'package.json'), JSON.stringify({ name: 'm3-ui-packed-rsc-consumer', private: true, type: 'module' }));
  await writeFile(join(nextDir, 'next.config.mjs'), "export default { output: 'export', experimental: { cpus: 2 } };\n");
  await writeFile(join(nextDir, 'app/layout.jsx'), 'export default function Layout({children}) { return <html lang="en"><body>{children}</body></html>; }\n');
  await copyFile(join(repoRoot, 'scripts/consumer-fixtures/next-page.jsx'), join(nextDir, 'app/page.jsx'));
  await copyFile(join(repoRoot, 'scripts/consumer-fixtures/runtime-probe.js'), join(nextDir, 'app/runtime-probe.jsx'));
  const consumerMatrix = [];
  for (const variant of [
    { name: 'current', react: react.version, reactDom: reactDom.version, types: reactTypes.version },
    { name: 'minimum', react: minimumReact, reactDom: minimumReact, types: minimumReact },
  ]) {
    if (variant.name === 'minimum') {
      run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', '--save-exact',
        `react@${variant.react}`, `react-dom@${variant.reactDom}`, `@types/react@${variant.types}`, `@types/react-dom@${variant.types}`], { cwd: consumerDir });
    }
    assert.equal((await readJson(join(consumerDir, 'node_modules/react/package.json'))).version, variant.react);
    assert.equal((await readJson(join(consumerDir, 'node_modules/react-dom/package.json'))).version, variant.reactDom);
    assert.equal((await readJson(join(consumerDir, 'node_modules/@types/react/package.json'))).version, variant.types);
    run(npm, ['ls', 'react', 'react-dom'], { cwd: consumerDir });
    run(process.execPath, ['--input-type=module', '-e',
      "import {Activity,createElement} from 'react'; import {renderToString} from 'react-dom/server'; if (!Activity) throw new Error('Activity is required'); renderToString(createElement(Activity,{mode:'visible'},createElement('p',null,'retained pane')));"], { cwd: consumerDir });
    run(npm, ['exec', '--', 'tsc', '-p', 'tsconfig.json'], { cwd: consumerDir });
    run(process.execPath, ['consumer-runner.mjs'], { cwd: consumerDir });
    await rm(join(nextDir, '.next'), { recursive: true, force: true });
    await rm(join(nextDir, 'out'), { recursive: true, force: true });
    run(process.execPath, [join(consumerDir, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], {
      cwd: nextDir, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    });
    const html = await readFile(join(nextDir, 'out/index.html'), 'utf8');
    for (const text of ['Server core:', 'Adaptive core:', 'Direct root client boundary', 'Direct selective client boundary']) {
      assert.ok(html.includes(text), `packed Next SSR must include ${text}`);
    }
    let browser = null;
    if (browserChecks) {
      const require = createRequire(join(repoRoot, 'apps/storybook/package.json'));
      const playwrightModule = join(dirname(require.resolve('@playwright/test/package.json')), 'index.mjs');
      const options = { uiPackageRoot: join(consumerDir, 'node_modules/@m3-ui/ui'), playwrightModule };
      const vite = await checkPackedBrowser({ ...options, outputRoot: join(consumerDir, 'fixtures/interactive/dist'), expectedReactVersion: variant.react });
      const next = await checkPackedBrowser({ ...options, outputRoot: join(nextDir, 'out') });
      browser = { vite, next: { ...next, frameworkManagedReact: true } };
    }
    consumerMatrix.push({ ...variant, browser, next: next.version, bundles: await readJson(join(consumerDir, 'consumer-bundle-report.json')), nextServerComponents: true });
  }
  console.log('Supported packed consumer matrix passed:', JSON.stringify(consumerMatrix));

  if (process.env.M3_UI_PACKAGE_REPORT) {
    const reportPath = resolve(process.env.M3_UI_PACKAGE_REPORT);
    await writeFile(
      reportPath,
      `${JSON.stringify({
        schemaVersion: 1,
        packages: [
          {
            name: tokensPacked.manifest.name,
            version: tokensPacked.manifest.version,
            private: tokensPacked.manifest.private,
            tarball: basename(tokensTarball),
            sha256: await sha256(tokensTarball),
            dependencies: tokensPacked.manifest.dependencies ?? {},
            exports: tokensPacked.manifest.exports ?? {},
          },
          {
            name: uiPacked.manifest.name,
            version: uiPacked.manifest.version,
            private: uiPacked.manifest.private,
            tarball: basename(uiTarball),
            sha256: await sha256(uiTarball),
            dependencies: uiPacked.manifest.dependencies ?? {},
            peerDependencies: uiPacked.manifest.peerDependencies ?? {},
            exports: uiPacked.manifest.exports ?? {},
          },
        ],
        validation: { browserBundle: true, typescript: true, nextServerComponents: true, minimumReact: true, browserRuntime: browserChecks },
        consumerMatrix,
      }, null, 2)}\n`,
    );
  }

  console.log('Packed external consumer smoke passed.');
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
