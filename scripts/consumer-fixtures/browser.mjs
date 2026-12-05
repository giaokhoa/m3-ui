import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

// Caller serves a Next production/export fixture containing:
// ThemeProvider(loadFonts=false), selective Button, TimeScroll(defaultValue 10:30),
// and ThreePaneScaffold(primary+secondary Expanded), with only their modular CSS.
// All imports should resolve to the npm-installed packed artifacts.
// argv: <baseURL> <installed-ui-package-root> <absolute-playwright-test-index.mjs>
export async function checkPackedNextPage({ baseURL, uiPackageRoot, playwrightModule }) {
  const { chromium, expect } = await import(pathToFileURL(playwrightModule).href);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ locale: 'en-US', colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(baseURL);
    const hour = page.getByRole('spinbutton', { name: 'Hour', exact: true });
    const minute = page.getByRole('spinbutton', { name: 'Minute', exact: true });
    await expect(hour).toHaveAttribute('aria-valuetext', '10 AM');
    await expect(minute).toHaveAttribute('aria-valuetext', '30 minutes');

    // An actual state change proves hydration attached the library handlers.
    await hour.press('ArrowDown');
    await expect(hour).toHaveAttribute('aria-valuetext', '11 AM');
    await minute.press('ArrowUp');
    await expect(minute).toHaveAttribute('aria-valuetext', '29 minutes');

    const readFields = () => page.locator('.scroll-field').evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node);
        const viewport = node.querySelector('.scroll-field__viewport');
        const item = node.querySelector('.scroll-field__item[data-selected]');
        const bounds = node.getBoundingClientRect();
        return {
          position: style.position,
          overflow: style.overflow,
          width: bounds.width,
          height: bounds.height,
          viewportPosition: getComputedStyle(viewport).position,
          itemPosition: getComputedStyle(item).position,
          itemFont: getComputedStyle(item).fontSize,
        };
      }),
    );
    const modular = await readFields();
    assert.equal(modular.length, 2);
    for (const field of modular) {
      assert.equal(field.position, 'relative');
      assert.equal(field.overflow, 'hidden');
      assert.equal(field.viewportPosition, 'absolute');
      assert.equal(field.itemPosition, 'absolute');
      assert.equal(field.width, 100);
      assert.equal(field.height, 120);
      assert.equal(field.itemFont, '57px');
    }
    const fullCss = await readFile(`${uiPackageRoot}/dist/styles.css`, 'utf8');
    await page.addStyleTag({ content: fullCss });
    const full = await readFields();
    assert.deepEqual(full, modular, 'modular TimeScroll styling must match the full stylesheet');
    await expect(page.getByRole('region', { name: 'Primary pane', exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Secondary pane', exact: true })).toBeVisible();
    assert.deepEqual(errors, [], 'no client runtime or hydration errors');
    return { modular, full, errors, finalTime: '11:29 AM' };
  } finally {
    await browser.close();
  }
}


export async function checkPackedBrowser({ outputRoot, uiPackageRoot, playwrightModule }) {
  const root = resolve(outputRoot);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      const file = resolve(root, `.${pathname.endsWith('/') ? pathname + 'index.html' : pathname}`);
      if (!file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
      const content = await readFile(file);
      response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(content);
    } catch { response.writeHead(404).end('Not found'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  try {
    return await checkPackedNextPage({ baseURL: `http://127.0.0.1:${server.address().port}`, uiPackageRoot, playwrightModule });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}
