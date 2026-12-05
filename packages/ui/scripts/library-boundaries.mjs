import { parseSync } from 'vite';
import { serverEntryNames } from './library-entries.mjs';

// Source CSS imports remain useful in Storybook/source development. Published
// JavaScript has an explicit stylesheet contract and must not import every token
// adapter through a root barrel. build-styles.mjs emits the complete CSS graph.
export function libraryBoundaries() {
  return {
    name: 'm3-library-boundaries',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/.*\.[jt]sx?$/.test(id)) return;
      const parsed = parseSync(id, code);
      if (parsed.errors.length) this.error(parsed.errors[0].message);
      const imports = parsed.program.body.filter((statement) =>
        statement.type === 'ImportDeclaration' && statement.source.value.endsWith('.css'));
      if (!imports.length) return;
      let output = code;
      for (const statement of imports.reverse()) {
        if (statement.specifiers.length) this.error(`CSS modules require an explicit packaging contract: ${id}`);
        output = output.slice(0, statement.start) + output.slice(statement.end);
      }
      return { code: output, map: null };
    },
    renderChunk(code, chunk) {
      if (!chunk.isEntry || serverEntryNames.has(chunk.name)) return;
      // Library-owned client boundaries survive bundling and can be imported
      // directly by an App Router Server Component. Pure helpers have separate entries.
      return { code: `'use client';\n${code}`, map: null };
    },
  };
}
