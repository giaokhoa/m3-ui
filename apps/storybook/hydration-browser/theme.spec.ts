import { expect, test } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }),
  );
});

test('default ThemeProvider hydrates without replacing server content and themes its overlay', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  let releaseClient!: () => void;
  const clientReady = new Promise<void>((resolve) => { releaseClient = resolve; });
  await page.route('**/client.tsx', async (route) => {
    await clientReady;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const input = page.getByRole('textbox', { name: 'Preserved input' });
  await expect(input).toBeVisible();
  await input.fill('Typed before hydration');
  releaseClient();
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(input).toHaveValue('Typed before hydration');
  await page.getByRole('button', { name: 'Open outer dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'outer dialog' });
  await expect(dialog).toBeVisible();
  const scope = page.getByTestId('outer-scope');
  const portal = page.locator('[data-m3-theme-portal]');
  await expect(portal).toHaveCount(1);
  expect(await dialog.evaluate((node) => node.closest('[data-m3-theme-portal]') !== null)).toBe(true);
  const oldPrimary = await scope.evaluate((node) => getComputedStyle(node).getPropertyValue('--primary'));
  await dialog.getByRole('button', { name: 'Change theme' }).click();
  await expect(scope).toHaveAttribute('data-theme', 'dark');
  await expect(portal).toHaveAttribute('data-theme', 'dark');
  const [primary, portalPrimary] = await Promise.all([
    scope.evaluate((node) => getComputedStyle(node).getPropertyValue('--primary')),
    portal.evaluate((node) => getComputedStyle(node).getPropertyValue('--primary')),
  ]);
  expect(primary).not.toBe(oldPrimary);
  expect(portalPrimary).toBe(primary);
  await dialog.getByRole('button', { name: 'Close outer dialog' }).click();
  await page.getByRole('button', { name: 'Unmount providers' }).click();
  await expect(portal).toHaveCount(0);
  runtime.assertClean();
});

test('an initially open overlay hydrates into its owned theme scope', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=initially-open');
  const dialog = page.getByRole('dialog', { name: 'outer dialog' });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  expect(await dialog.evaluate((node) => node.closest('[data-m3-theme-portal]') !== null)).toBe(true);
  await dialog.getByRole('button', { name: 'Close outer dialog' }).click();
  await page.getByRole('button', { name: 'Unmount providers' }).click();
  await expect(page.locator('[data-m3-theme-portal]')).toHaveCount(0);
  runtime.assertClean();
});

test('nested providers route overlays to independent scopes and clean up each owned host', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=nested');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(page.locator('[data-m3-theme-portal]')).toHaveCount(2);
  const colors: string[] = [];
  for (const name of ['outer', 'inner']) {
    await page.getByRole('button', { name: `Open ${name} dialog` }).click();
    const dialog = page.getByRole('dialog', { name: `${name} dialog` });
    await expect(dialog).toBeVisible();
    const primary = await page.getByTestId(`${name}-scope`).evaluate(
      (node) => getComputedStyle(node).getPropertyValue('--primary'),
    );
    const portal = await dialog.evaluate((node) => {
      const host = node.closest('[data-m3-theme-portal]');
      return host && {
        mode: host.getAttribute('data-theme'),
        primary: getComputedStyle(host).getPropertyValue('--primary'),
      };
    });
    expect(portal).toEqual({ mode: name === 'outer' ? 'light' : 'dark', primary });
    colors.push(primary);
    await dialog.getByRole('button', { name: `Close ${name} dialog` }).click();
  }
  expect(colors[0]).not.toBe(colors[1]);
  await page.getByRole('button', { name: 'Unmount providers' }).click();
  await expect(page.locator('[data-m3-theme-portal]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mount providers' }).click();
  await expect(page.locator('[data-m3-theme-portal]')).toHaveCount(2);
  runtime.assertClean();
});

test('an external portal host remains caller-owned across hydration and provider cleanup', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=external');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  const host = page.locator('#external-theme-host');
  await expect(page.locator('[data-m3-theme-portal]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open outer dialog' }).click();
  const dialog = host.getByRole('dialog', { name: 'outer dialog' });
  await expect(dialog).toBeVisible();
  await expect(host).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByTestId('outer-overlay-color')).toHaveCSS('color', 'rgb(102, 51, 153)');
  await dialog.getByRole('button', { name: 'Change theme' }).click();
  await expect(page.getByTestId('outer-scope')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByTestId('outer-overlay-color')).toHaveCSS('color', 'rgb(102, 51, 153)');
  await dialog.getByRole('button', { name: 'Close outer dialog' }).click();
  await page.getByRole('button', { name: 'Unmount providers' }).click();
  await expect(host).toHaveCount(1);
  await expect(host).toBeEmpty();
  await expect(host).toHaveAttribute('style', '--primary:rebeccapurple');
  runtime.assertClean();
});
