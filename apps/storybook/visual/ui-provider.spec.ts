import { expect, test, type Locator } from '@playwright/test';

async function transitionDuration(scope: Locator) {
  return scope.locator('.switch__thumb-shell').evaluate((element) => getComputedStyle(element).transitionDuration);
}

test('UIProvider inherits labels and formatting, honors a nested locale, and scopes localized portals', async ({ page }) => {
  await page.goto('/iframe.html?id=foundations-uiprovider--locale-inheritance&viewMode=story');
  const picker = page.getByTestId('localized-picker');
  await expect(picker.getByText('Chọn ngày', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Giờ', exact: true })).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Tháng sau', exact: true })).toBeVisible();
  await expect(page.getByTestId('nested-locale').getByText('Aug 26, 2026', { exact: true })).toBeVisible();
  await expect(page.getByTestId('nested-locale').getByText('Birthday', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open localized dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Calendar dialog' });
  await expect(dialog.getByText('Chọn ngày', { exact: true })).toBeVisible();
  await expect(dialog.locator('xpath=ancestor::*[@data-m3-theme-portal]')).toHaveAttribute('lang', 'vi-VN');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(picker.getByText('Select date', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Hour', exact: true })).toBeVisible();
});

for (const locale of ['Arabic', 'Hebrew']) {
  test(`${locale} locale keeps DOM direction and React Aria keyboard navigation aligned`, async ({ page }) => {
    await page.goto('/iframe.html?id=foundations-uiprovider--locale-inheritance&viewMode=story');
    await page.getByRole('button', { name: locale, exact: true }).click();
    const first = page.getByRole('tab', { name: 'First', exact: true });
    await expect(first).toHaveCSS('direction', 'rtl');
    await first.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Second', exact: true })).toBeFocused();
    await expect(page.getByTestId('nested-locale')).toHaveCSS('direction', 'ltr');
  });
}

test('auto follows live media changes while nested full and reduced policies preserve state and focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/iframe.html?id=foundations-uiprovider--motion-preferences&viewMode=story');
  const inherited = page.getByTestId('inherited');
  const full = page.getByTestId('full');
  const reduced = page.getByTestId('reduced');
  const normal = await transitionDuration(full);
  expect(normal).not.toBe('0s');
  await expect.poll(() => transitionDuration(reduced)).toBe('0s');
  await expect.poll(() => transitionDuration(page.getByTestId('nested-full'))).toBe(normal);
  await expect.poll(() => transitionDuration(page.getByTestId('nested-reduced'))).toBe('0s');
  await expect.poll(() => transitionDuration(inherited)).toBe(normal);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => transitionDuration(inherited)).toBe('0s');
  await expect.poll(() => transitionDuration(full)).toBe(normal);
  const toggle = reduced.getByRole('switch');
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeFocused();
  await expect(reduced.locator('output')).toHaveText('on');
  const reducedGeometry = await reduced.locator('.switch__thumb-shell').boundingBox();
  await full.getByRole('switch').focus();
  await page.keyboard.press('Space');
  await expect(full.getByRole('switch')).toBeChecked();
  await expect.poll(async () => (await full.locator('.switch__thumb-shell').boundingBox())?.width).toBe(reducedGeometry?.width);
  await page.getByRole('button', { name: 'Use full', exact: true }).click();
  await expect.poll(() => transitionDuration(inherited)).toBe(normal);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Use auto', exact: true }).click();
  await expect.poll(() => transitionDuration(inherited)).toBe(normal);
});

test('reduced shared ripple retains a visible press without movement and full preserves the Material animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/iframe.html?id=foundations-uiprovider--motion-preferences&viewMode=story');
  const reduced = page.getByTestId('reduced');
  await reduced.getByRole('button').hover();
  await page.mouse.down();
  const wave = reduced.locator('.ripple__wave');
  await expect(wave).toHaveCSS('animation-name', 'none');
  expect(await wave.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0);
  await page.mouse.up();
  await expect(wave).toHaveCount(0);
  const full = page.getByTestId('full');
  await full.getByRole('button').hover();
  await page.mouse.down();
  await expect(full.locator('.ripple__wave')).not.toHaveCSS('animation-name', 'none');
  await page.mouse.up();
});

async function paneFrame(pane: Locator) {
  return pane.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: box.x, width: box.width, opacity: getComputedStyle(element).opacity };
  });
}

test('reduced adaptive motion renders the target frame and preserves focus and draft through a policy change', async ({ page }) => {
  await page.goto('/iframe.html?id=foundations-uiprovider--adaptive-motion&viewMode=story');
  const input = page.getByRole('textbox', { name: 'Retained layout draft' });
  await input.fill('Retained draft');
  await page.getByRole('button', { name: 'Seek layout midpoint' }).click();
  const pane = page.getByRole('region', { name: 'Nội dung phụ' });
  await expect(pane).toHaveCSS('opacity', '0.25');
  await page.getByRole('button', { name: 'Reduced layout motion' }).click();
  await expect(pane).toHaveCSS('opacity', '1');
  const target = await paneFrame(pane);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Retained draft');
  await page.getByRole('button', { name: 'Finish layout' }).click();
  expect(await paneFrame(pane)).toEqual(target);
});

test('the adaptive default driver completes reduced motion and retains full timing', async ({ page }) => {
  await page.clock.install();
  await page.goto('/iframe.html?id=foundations-uiprovider--adaptive-motion&viewMode=story');
  await expect(page.getByRole('region', { name: 'Nội dung chính' })).toBeVisible();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.getByRole('button', { name: 'Animate layout', exact: true }).click();
  await page.clock.runFor(100);
  await expect(page.getByTestId('layout-operation')).toHaveText('running');
  await page.clock.runFor(650);
  await expect(page.getByTestId('layout-operation')).toHaveText('complete');
  await page.reload();
  await page.getByRole('button', { name: 'Reduced layout motion' }).click();
  await page.getByRole('button', { name: 'Animate layout', exact: true }).click();
  await page.clock.runFor(100);
  await expect(page.getByTestId('layout-operation')).toHaveText('complete');
  await expect(page.getByRole('region', { name: 'Nội dung phụ' })).toHaveCSS('opacity', '1');
});
