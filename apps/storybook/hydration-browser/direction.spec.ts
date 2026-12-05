import { fileURLToPath } from 'node:url';
import { expect, test, type Locator } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

async function centerX(locator: Locator) {
  return locator.evaluate((node) => {
    const bounds = node.getBoundingClientRect();
    return bounds.left + bounds.width / 2;
  });
}

async function assertDirection(scope: Locator, direction: 'ltr' | 'rtl') {
  const input = scope.locator('.time-input');
  const selectors = scope.locator('.time-picker__selectors');
  const scroll = scope.locator('.time-scroll');
  const toggle = scope.locator('.toggle-button .button__content');
  for (const control of [input, selectors, scroll, toggle]) {
    await expect.soft(control).toHaveCSS('direction', direction);
  }
  const hour = await centerX(input.getByRole('textbox', { name: 'Hour', exact: true }));
  const minute = await centerX(input.getByRole('textbox', { name: 'Minute', exact: true }));
  const dialHour = await centerX(selectors.locator('.time-picker__time-selector').nth(0));
  const dialMinute = await centerX(selectors.locator('.time-picker__time-selector').nth(1));
  const icon = await centerX(toggle.locator('.button__icon'));
  const label = await centerX(toggle.getByTestId('toggle-label'));
  if (direction === 'ltr') {
    expect.soft(hour).toBeLessThan(minute);
    expect.soft(dialHour).toBeLessThan(dialMinute);
    expect.soft(icon).toBeLessThan(label);
  } else {
    expect.soft(hour).toBeGreaterThan(minute);
    expect.soft(dialHour).toBeGreaterThan(dialMinute);
    expect.soft(icon).toBeGreaterThan(label);
  }
  // Scroll columns intentionally keep hour/minute numeric reading order in both locales.
  await expect(scroll.locator('.time-scroll__fields')).toHaveCSS('direction', 'ltr');
  expect(await centerX(scroll.locator('.time-scroll__field--hour'))).toBeLessThan(
    await centerX(scroll.locator('.time-scroll__field--minute')),
  );
  const search = scope.getByRole('searchbox');
  await expect(search).toHaveCSS('direction', direction);
  const alignment = await search.evaluate((node) => getComputedStyle(node).textAlign);
  expect.soft(['start', direction === 'rtl' ? 'right' : 'left']).toContain(alignment);
}

for (const name of ['nested', 'explicit']) {
  test(`${name} LTR controls retain their effective direction inside an Arabic scope`, async ({ page }) => {
    const runtime = installBrowserRuntimeGuard(page);
    await page.goto('/?scenario=direction');
    await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
    await assertDirection(page.getByTestId('direction-baseline'), 'ltr');
    await assertDirection(page.getByTestId(`direction-${name}`), 'ltr');
    await assertDirection(page.getByTestId('direction-rtl'), 'rtl');
    runtime.assertClean();
  });
}

test('server-rendered centered app-bar titles respect the nearest direction before measurement', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  let releaseClient!: () => void;
  const ready = new Promise<void>((resolve) => { releaseClient = resolve; });
  await page.route('**/client.tsx', async (route) => { await ready; await route.continue(); });
  try {
    await page.goto('/?scenario=direction', { waitUntil: 'commit' });
    // Load the public CSS while the client is held, so this measures the actual SSR fallback.
    await page.addStyleTag({ path: fileURLToPath(new URL('../../../packages/ui/dist/styles.css', import.meta.url)) });
    for (const name of ['baseline', 'rtl', 'nested', 'explicit']) {
      const bar = page.getByTestId(`direction-${name}`).locator('.top-app-bar');
      await expect(bar).not.toHaveAttribute('data-center-layout');
      const title = bar.locator('.top-app-bar__collapsed-title-group');
      expect.soft(Math.abs(await centerX(title) - await centerX(bar)), name).toBeLessThan(1);
    }
  } finally {
    releaseClient();
  }
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  runtime.assertClean();
});
