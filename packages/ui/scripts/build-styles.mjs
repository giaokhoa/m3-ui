import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expandStyleSources } from './generated-style-dependencies.mjs';
import { styleEntries } from './style-entries.mjs';
import { collectSourceStyles } from './source-style-graph.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = resolve(packageRoot, 'dist/styles');

function header(name, sources) {
  return [
    `/* @m3-ui/ui modular styles: ${name}`,
    ' * Self-contained entry generated from source CSS.',
    ` * Sources: ${sources.join(', ')}`,
    ' */',
    '',
  ].join('\n');
}

await mkdir(outputRoot, { recursive: true });

const entries = { ...styleEntries, full: collectSourceStyles('src/index.ts') };
for (const [name, sources] of Object.entries(entries)) {
  const expandedSources = expandStyleSources(sources);
  const chunks = [];
  for (const source of expandedSources) {
    const content = await readFile(resolve(packageRoot, source), 'utf8');
    chunks.push(`/* ${source} */\n${content.trim()}\n`);
  }

  const output = `${header(name, expandedSources)}${chunks.join('\n')}`;
  const target = name === 'full' ? resolve(packageRoot, 'dist/styles.css') : resolve(outputRoot, `${name}.css`);
  await writeFile(target, output, 'utf8');
}

console.log(`Built ${Object.keys(styleEntries).length} modular style entries.`);
