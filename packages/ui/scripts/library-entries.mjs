import { componentCatalog } from './component-catalog.mjs';

export const libraryEntries = {
  index: 'src/index.ts',
  layout: 'src/layout/index.ts',
  'entries/theme': 'src/theme/index.ts',
  core: 'src/core.ts',
  'layout-core': 'src/layout/core.ts',
  typography: 'src/theme/typography/typeScale.ts',
  ...Object.fromEntries(Object.entries(componentCatalog).map(([name, entry]) =>
    [`entries/${name}`, entry.module])),
};
export const serverEntryNames = new Set(['core', 'layout-core', 'typography']);
