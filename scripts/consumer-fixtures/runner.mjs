import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build, createServer } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

const root = process.cwd();
const budgets = JSON.parse(await readFile(resolve(root, 'consumer-budgets.json'), 'utf8'));
const common = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';\n`;
const buttonImports = `import { Button } from '@m3-ui/ui/button';
import { ThemeProvider } from '@m3-ui/ui/theme';\n`;
const render = (tree) => `createRoot(document.getElementById('root')).render(${tree});\n`;
const fixtures = {
  native: common + render(`h('button', {}, 'Ready')`),
  button: common + buttonImports + `import '@m3-ui/ui/styles/button.css';\n` +
    render(`h(ThemeProvider, {loadExternalFonts:false}, h(Button, {}, 'Ready'))`),
  dynamic: common + buttonImports + `import '@m3-ui/ui/styles/button.css';\n` +
    render(`h(ThemeProvider, {loadExternalFonts:false, sourceColor:'#6750a4'}, h(Button, {}, 'Ready'))`),
  full: common + buttonImports + `import '@m3-ui/ui/styles.css';\n` +
    render(`h(ThemeProvider, {loadExternalFonts:false}, h(Button, {}, 'Ready'))`),
  'time-scroll': common + `import { TimeScroll } from '@m3-ui/ui/time-picker';
import { ThemeProvider } from '@m3-ui/ui/theme';
import '@m3-ui/ui/styles/time-picker.css';\n` +
    render(`h(ThemeProvider, {loadExternalFonts:false}, h(TimeScroll, {defaultValue:{hour:9,minute:30}}))`),
};
const reports = {};
for (const [name, source] of Object.entries(fixtures)) {
  const directory = resolve(root, 'fixtures', name);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'entry.js'), source);
  await writeFile(resolve(directory, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="./entry.js"></script></body></html>');
  const result = await build({ configFile: false, root: directory, logLevel: 'error', build: { target: 'es2022', write: false } });
  const output = result.output;
  const scripts = output.filter((file) => file.type === 'chunk');
  const styles = output.filter((file) => file.type === 'asset' && file.fileName.endsWith('.css'));
  const js = scripts.map((file) => file.code);
  const css = styles.map((file) => String(file.source));
  const bytes = (items) => items.reduce((total, source) => total + Buffer.byteLength(source), 0);
  const gzip = (items) => items.reduce((total, source) => total + gzipSync(source, { level: 9 }).length, 0);
  const modules = [...new Set(scripts.flatMap((file) => Object.keys(file.modules)))];
  reports[name] = { jsBytes: bytes(js), jsGzip: gzip(js), cssBytes: bytes(css), cssGzip: gzip(css) };
  const limit = budgets.fixtures[name];
  assert.ok(limit, `${name} needs a reviewed budget`);
  assert.ok(reports[name].jsGzip <= limit.jsGzipMax, `${name} JS gzip ${reports[name].jsGzip} > ${limit.jsGzipMax}`);
  assert.ok(reports[name].cssGzip <= limit.cssGzipMax, `${name} CSS gzip ${reports[name].cssGzip} > ${limit.cssGzipMax}`);
  const renderedCss = css.join('\n');
  if (name === 'button' || name === 'dynamic') {
    assert.match(renderedCss, /\.button/);
    assert.doesNotMatch(renderedCss, /\.date-picker|\.time-picker|\.three-pane-scaffold/);
    assert.equal(modules.some((id) => /@m3-ui\/tokens\/.*\.css/.test(id)), false, 'JS must not retain unrelated token CSS');
  }
  if (name === 'time-scroll') assert.match(renderedCss, /\.scroll-field/);
  if (name === 'full') assert.match(renderedCss, /\.navigation-suite-scaffold/);
}
assert.ok(reports.button.cssGzip < reports.full.cssGzip, 'modular CSS must stay smaller than the full stylesheet');
await writeFile(resolve(root, 'consumer-bundle-report.json'), JSON.stringify(reports, null, 2) + '\n');
console.log('Packed representative bundles and budgets passed:', JSON.stringify(reports));

// A real SSR -> hydrateRoot browser fixture uses the installed React version.
// Next's browser runtime is framework-managed and cannot prove this support floor.
const interactiveRoot = resolve(root, 'fixtures/interactive');
await mkdir(interactiveRoot, { recursive: true });
await writeFile(resolve(interactiveRoot, 'app.js'), `
import { createElement as h } from 'react';
import RuntimeProbe from '../../runtime-probe.js';
import { ThemeProvider } from '@m3-ui/ui/theme';
import { Button } from '@m3-ui/ui/button';
import { TimeScroll } from '@m3-ui/ui/time-picker';
import { ThreePaneScaffold } from '@m3-ui/ui/three-pane-scaffold';
import { calculateWindowAdaptiveInfo, calculatePaneScaffoldDirective, PaneAdaptedValue, supportingPaneScaffoldOrder } from '@m3-ui/ui/layout/core';
import '@m3-ui/ui/styles/button.css';
import '@m3-ui/ui/styles/time-picker.css';
import '@m3-ui/ui/styles/three-pane-scaffold.css';
const directive = calculatePaneScaffoldDirective(calculateWindowAdaptiveInfo({width:1024,height:900}));
const value = {primary:PaneAdaptedValue.Expanded,secondary:PaneAdaptedValue.Expanded,tertiary:PaneAdaptedValue.Hidden};
export function App() {
  return h(ThemeProvider,{loadExternalFonts:false},
    h(RuntimeProbe),
    h('input',{'aria-label':'Pre-hydration input',defaultValue:'Server value'}),
    h(Button,{},'Ready'),
    h(TimeScroll,{defaultValue:{hour:10,minute:30}}),
    h(ThreePaneScaffold,{directive,value,paneOrder:supportingPaneScaffoldOrder,primaryPane:h('p',{},'Primary'),secondaryPane:h('p',{},'Secondary'),style:{height:300}}));
}
`);
await writeFile(resolve(interactiveRoot, 'entry.js'), "import {createElement} from 'react'; import {hydrateRoot} from 'react-dom/client'; import {App} from './app.js'; hydrateRoot(document.getElementById('root'),createElement(App));\n");
const server = await createServer({configFile:false,root:interactiveRoot,server:{middlewareMode:true},ssr:{noExternal:['@m3-ui/ui','@material/material-color-utilities']}});
let markup;
try {
  const { App } = await server.ssrLoadModule('/app.js');
  markup = renderToString(createElement(App));
  assert.doesNotMatch(markup, /fonts\.googleapis\.com|loadfonts=|loadFonts=/,
    'packed-consumer SSR must not emit third-party fonts or unrecognized ThemeProvider props');
} finally { await server.close(); }
await writeFile(resolve(interactiveRoot,'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body><div id="root">${markup}</div><script type="module" src="./entry.js"></script></body></html>`);
await build({configFile:false,root:interactiveRoot,logLevel:'error',build:{target:'es2022'}});
