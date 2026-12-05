import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function resolveModule(from, specifier) {
  const base = resolve(dirname(from), specifier.replace(/\.js$/, ''));
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]
    .find((candidate) => existsSync(candidate) && /\.(?:tsx?|css)$/.test(candidate));
}

// Follow the value import/export graph. Type-only dependencies do not ship styles.
// This is packaging metadata, independent of the family catalog being checked.
export function collectSourceStyles(entry) {
  const visited = new Set();
  const styles = new Set();
  const visit = (file) => {
    if (visited.has(file)) return;
    visited.add(file);
    const parsed = parseSync(file, readFileSync(file, 'utf8'));
    if (parsed.errors.length) throw new Error(`Cannot parse ${file}: ${parsed.errors[0].message}`);
    for (const statement of parsed.program.body) {
      if (!['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(statement.type)) continue;
      if (!statement.source || statement.importKind === 'type' || statement.exportKind === 'type') continue;
      if (statement.specifiers?.length && statement.specifiers.every((specifier) =>
        specifier.importKind === 'type' || specifier.exportKind === 'type')) continue;
      const specifier = statement.source.value;
      if (specifier.startsWith('@m3-ui/tokens/') && specifier.endsWith('.css')) {
        styles.add(`../tokens/dist/generated/${specifier.slice('@m3-ui/tokens/'.length)}`);
      } else if (specifier.startsWith('.')) {
        const dependency = resolveModule(file, specifier);
        if (!dependency) throw new Error(`Cannot resolve ${specifier} from ${file}`);
        if (dependency.endsWith('.css')) styles.add(relative(packageRoot, dependency));
        else visit(dependency);
      }
    }
  };
  visit(resolve(packageRoot, entry));
  return [...styles];
}
