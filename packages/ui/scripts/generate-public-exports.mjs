import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicSurfaces } from './public-surfaces.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const mismatches = [];

async function output(path, content) {
  const destination = resolve(packageRoot, path);
  let current;
  try {
    current = await readFile(destination, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (current === content) return;
  if (check) {
    mismatches.push(path);
    return;
  }
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, content);
}

for (const surface of publicSurfaces) {
  if (surface.symbols.length === 0)
    throw new Error(`Empty public entrypoint: ${surface.subpath}`);
  const bySource = new Map();
  for (const symbol of surface.symbols) {
    if (!bySource.has(symbol.from)) bySource.set(symbol.from, []);
    bySource.get(symbol.from).push(symbol);
  }
  const lines = [
    '// Generated from scripts/public-exports.mjs. Edit the named allowlist, then run exports:generate.',
    `// ${surface.tier} interface; ${surface.server ? 'server-callable utilities' : 'client boundary emitted in the package build'}.`,
  ];
  for (const [source, symbols] of [...bySource].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    let specifier = relative(dirname(surface.source), source)
      .replace(/\\/g, '/')
      .replace(/\.tsx?$/, '');
    if (!specifier.startsWith('.')) specifier = './' + specifier;
    for (const typeOnly of [false, true]) {
      const names = symbols
        .filter((s) => s.typeOnly === typeOnly)
        .map((s) => s.name);
      if (!names.length) continue;
      lines.push(
        `export ${typeOnly ? 'type ' : ''}{`,
        ...names.map((name) => `  ${name},`),
        `} from '${specifier}';`,
      );
    }
  }
  await output(surface.source, lines.join('\n') + '\n');
}

const manifest = JSON.parse(
  await readFile(resolve(packageRoot, 'package.json'), 'utf8'),
);
const exports = Object.fromEntries(
  publicSurfaces.map((surface) => [
    surface.subpath,
    {
      types: './dist/' + surface.source.slice(4).replace(/\.ts$/, '.d.ts'),
      import: './dist/' + surface.output + '.js',
    },
  ]),
);
for (const [subpath, entry] of Object.entries(manifest.exports)) {
  if (subpath.includes('styles')) exports[subpath] = entry;
}
manifest.exports = exports;
await output('package.json', JSON.stringify(manifest, null, 2) + '\n');

if (mismatches.length) {
  throw new Error(
    'Public export artifacts are stale. Run pnpm --filter @m3-ui/ui exports:generate:\n' +
      mismatches.join('\n'),
  );
}
console.log(
  `${check ? 'Checked' : 'Generated'} ${publicSurfaces.length} explicit public entrypoints.`,
);
