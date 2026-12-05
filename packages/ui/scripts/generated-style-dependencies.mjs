import { listCssAdapterNames } from '../../tokens/style-dictionary/adapter-registry.mjs';

const themeFoundationCss = '../tokens/dist/generated/theme.css';
const motionFoundationCss = 'src/provider/motion.css';
const generatedAdapterNames = new Set(listCssAdapterNames());

// Structural dependencies come from the runtime source graph; this layer only
// inserts Style Dictionary adapters before their structural CSS consumers.
function generatedAdapterFor(source) {
  if (!source.startsWith('src/')) return null;
  const fileName = source.split('/').at(-1);
  if (!fileName?.endsWith('.css')) return null;
  const name = fileName.slice(0, -'.css'.length);
  return generatedAdapterNames.has(name)
    ? `../tokens/dist/generated/${name}.css`
    : null;
}

export function expandStyleSources(sources) {
  const expanded = [themeFoundationCss, motionFoundationCss];
  const add = (source) => {
    const generatedAdapter = generatedAdapterFor(source);
    if (generatedAdapter && !expanded.includes(generatedAdapter)) {
      expanded.push(generatedAdapter);
    }
    if (!expanded.includes(source)) expanded.push(source);
  };
  for (const source of sources) add(source);
  return expanded;
}
