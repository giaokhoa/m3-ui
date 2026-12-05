import { componentCatalog } from './component-catalog.mjs';
import { publicExports } from './public-exports.mjs';

export const publicSymbols = publicExports
  .flatMap((entry) => [
    ...entry.values.map((name) => ({ ...entry, name, typeOnly: false })),
    ...entry.types.map((name) => ({ ...entry, name, typeOnly: true })),
  ])
  .map(({ values, types, ...entry }) => entry);

const seen = new Set();
for (const symbol of publicSymbols) {
  if (seen.has(symbol.name))
    throw new Error(`Duplicate public export: ${symbol.name}`);
  seen.add(symbol.name);
  if (!['stable', 'advanced', 'experimental'].includes(symbol.tier)) {
    throw new Error(`Unclassified public export: ${symbol.name}`);
  }
  if (symbol.family && !componentCatalog[symbol.family]) {
    throw new Error(
      `Unknown component family for ${symbol.name}: ${symbol.family}`,
    );
  }
}

function surface(subpath, source, output, tier, server, include) {
  return {
    subpath,
    source,
    output,
    tier,
    server,
    symbols: publicSymbols
      .filter(include)
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export const publicSurfaces = [
  surface(
    './locales', 'src/locales/index.ts', 'locales/index',
    'stable', true, (s) => s.scope === 'locales',
  ),
  // Locale packs are opt-in: they do not participate in the root symbol allowlist.
  surface(
    './provider',
    'src/provider/index.ts',
    'entries/provider',
    'stable',
    false,
    (s) => s.scope === 'provider' && s.tier === 'stable',
  ),
  surface(
    '.',
    'src/index.ts',
    'index',
    'stable',
    false,
    (s) => s.tier === 'stable' && s.scope !== 'locales',
  ),
  surface(
    './layout',
    'src/layout/index.ts',
    'layout',
    'stable',
    false,
    (s) => s.scope === 'layout' && s.tier === 'stable',
  ),
  surface(
    './theme',
    'src/theme/index.ts',
    'entries/theme',
    'stable',
    false,
    (s) => s.scope === 'theme' && s.tier === 'stable',
  ),
  surface(
    './advanced',
    'src/advanced.ts',
    'advanced',
    'advanced',
    false,
    (s) => s.tier === 'advanced',
  ),
  surface(
    './layout/advanced',
    'src/layout/advanced.ts',
    'layout-advanced',
    'advanced',
    false,
    (s) => s.scope === 'layout' && s.tier === 'advanced',
  ),
  surface(
    './experimental',
    'src/experimental.ts',
    'experimental',
    'experimental',
    false,
    (s) => s.tier === 'experimental',
  ),
  surface(
    './core',
    'src/core.ts',
    'core',
    'advanced',
    true,
    (s) => s.scope === 'theme' && s.server,
  ),
  surface(
    './layout/core',
    'src/layout/core.ts',
    'layout-core',
    'advanced',
    true,
    (s) => s.scope === 'layout' && s.server,
  ),
  surface(
    './typography',
    'src/entries/typography.ts',
    'typography',
    'stable',
    true,
    (s) => s.from.startsWith('src/theme/typography/'),
  ),
  ...Object.keys(componentCatalog).map((name) =>
    surface(
      `./${name}`,
      `src/entries/${name}.ts`,
      `entries/${name}`,
      name === 'three-pane-scaffold' ? 'advanced' : 'stable',
      false,
      (s) =>
        s.family === name &&
        (s.tier === 'stable' || name === 'three-pane-scaffold'),
    ),
  ),
];

export function canonicalPublicImport(symbol) {
  if (symbol.from.startsWith('src/theme/typography/'))
    return '@m3-ui/ui/typography';
  if (symbol.tier === 'experimental') return '@m3-ui/ui/experimental';
  if (symbol.server && symbol.tier === 'advanced') {
    return symbol.scope === 'layout'
      ? '@m3-ui/ui/layout/core'
      : '@m3-ui/ui/core';
  }
  if (symbol.tier === 'advanced') {
    return symbol.scope === 'layout'
      ? '@m3-ui/ui/layout/advanced'
      : '@m3-ui/ui/advanced';
  }
  if (symbol.scope === 'layout') return '@m3-ui/ui/layout';
  if (symbol.scope === 'theme') return '@m3-ui/ui/theme';
  if (symbol.scope === 'provider') return '@m3-ui/ui/provider';
  if (symbol.scope === 'locales') return '@m3-ui/ui/locales';
  return symbol.family ? `@m3-ui/ui/${symbol.family}` : '@m3-ui/ui';
}
