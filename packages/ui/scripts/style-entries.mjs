import { componentCatalog } from './component-catalog.mjs';
import { collectSourceStyles } from './source-style-graph.mjs';

// One public-family inventory; runtime imports determine transitive CSS closure.
export const publicComponentModules = Object.fromEntries(
  Object.entries(componentCatalog).map(([name, entry]) => [name, `src/entries/${name}.ts`]),
);
export const publicComponentStyleSources = Object.fromEntries(
  Object.entries(componentCatalog).map(([name, entry]) => [name, entry.style]),
);
export const styleEntries = Object.fromEntries(
  Object.entries(componentCatalog).map(([name, entry]) => {
    const sources = collectSourceStyles(publicComponentModules[name]);
    if (!sources.includes(entry.style)) throw new Error(`${name} does not import its own style: ${entry.style}`);
    return [name, [...sources.filter((source) => source !== entry.style), entry.style]];
  }),
);
