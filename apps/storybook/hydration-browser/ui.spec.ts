import { expect, test } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

test.use({ locale: 'en-US', reducedMotion: 'reduce' });

test('UI locale and auto motion hydrate deterministically and reach a nested portal', async ({ page, request }) => {
  const html = await (await request.get('/?scenario=ui')).text();
  expect(html).toContain('lang="vi-VN"');
  expect(html).toContain('Chọn ngày');
  expect(html).toContain('aria-label="Giờ"');
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=ui');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(page.getByRole('textbox', { name: 'Giờ' })).toHaveValue('01');
  await page.getByRole('button', { name: 'Open Arabic dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Arabic calendar' });
  const portal = dialog.locator('xpath=ancestor::*[@data-m3-theme-portal]');
  await expect(portal).toHaveAttribute('lang', 'ar-EG');
  await expect(portal).toHaveAttribute('dir', 'rtl');
  await expect(portal).toHaveAttribute('data-m3-motion', 'reduced');
  await expect(dialog.getByText('Chọn ngày', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open Arabic dialog' })).toBeFocused();
  runtime.assertClean();
});
