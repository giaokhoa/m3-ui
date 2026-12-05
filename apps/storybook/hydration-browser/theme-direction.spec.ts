import { expect, test } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

test('plain themes preserve live document and wrapper direction while explicit attributes win', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=theme-direction');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  const documentTheme = page.getByTestId('document-theme');
  const wrapperTheme = page.getByTestId('wrapper-theme');
  for (const scope of [documentTheme, wrapperTheme]) {
    expect.soft(await scope.getAttribute('dir')).toBeNull();
    expect.soft(await scope.getAttribute('lang')).toBeNull();
  }
  await expect.soft(wrapperTheme).toHaveCSS('direction', 'rtl');
  await page.getByRole('button', { name: 'Toggle wrapper direction' }).click();
  await expect(wrapperTheme).toHaveCSS('direction', 'ltr');
  await page.getByRole('button', { name: 'Toggle wrapper direction' }).click();
  await expect.soft(wrapperTheme).toHaveCSS('direction', 'rtl');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await expect.soft(documentTheme).toHaveCSS('direction', 'rtl');
  await expect.soft(documentTheme.getByRole('button')).toHaveCSS('direction', 'rtl');
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
  await expect(documentTheme).toHaveCSS('direction', 'ltr');
  const explicit = page.getByTestId('explicit-theme');
  await expect(explicit).toHaveAttribute('dir', 'rtl');
  await expect(explicit).toHaveAttribute('lang', 'he-IL');
  await expect(explicit).toHaveCSS('direction', 'rtl');
  runtime.assertClean();
});

test('an actual UIProvider keeps theme portals and React Aria direction aligned through locale updates', async ({ page }) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=theme-direction');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await page.getByRole('button', { name: 'Open scoped dialog' }).click();
  const theme = page.getByTestId('ui-theme');
  const dialog = page.getByRole('dialog', { name: 'Scoped navigation' });
  const portal = dialog.locator('xpath=ancestor::*[@data-m3-theme-portal]');
  for (const scope of [theme, portal]) {
    await expect(scope).toHaveAttribute('dir', 'rtl');
    await expect(scope).toHaveAttribute('lang', 'ar-EG');
  }
  const first = dialog.getByRole('tab', { name: 'First', exact: true });
  const second = dialog.getByRole('tab', { name: 'Second', exact: true });
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await dialog.getByRole('button', { name: 'Use English' }).click();
  for (const scope of [theme, portal]) {
    await expect(scope).toHaveAttribute('dir', 'ltr');
    await expect(scope).toHaveAttribute('lang', 'en-US');
  }
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(second).toBeFocused();
  await expect(dialog.getByRole('tabpanel', { name: 'Second' })).toBeVisible();
  runtime.assertClean();
});
