import { expect, test, type Page } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

async function openFixture(page: Page, scenario = 'issue-492') {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }),
  );
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto(`/?scenario=${scenario}`);
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  return runtime;
}

test('ThemeProvider customization hydrates without fonts, scopes component shapes/motion and themed portals', async ({ page }) => {
  const runtime = await openFixture(page);
  await expect(page.locator('link[href*="fonts.googleapis.com"]')).toHaveCount(0);
  await expect(page.getByTestId('issue-theme')).toHaveAttribute('data-m3-motion-scheme', 'expressive');
  await expect(page.getByTestId('nested-theme')).toHaveAttribute('data-m3-motion-scheme', 'standard');

  expect(await page.getByTestId('shaped-button').evaluate((node) => getComputedStyle(node).getPropertyValue('--_button-container-radius').trim())).toBe('24px');
  expect(await page.getByTestId('shaped-card').evaluate((node) => getComputedStyle(node).getPropertyValue('--_card-container-radius').trim())).toBe('22px');
  expect(await page.getByTestId('nested-shaped-card').evaluate((node) => getComputedStyle(node).getPropertyValue('--_card-container-radius').trim())).toBe('14px');
  const outerDuration = await page.getByTestId('outer-motion-switch').evaluate((node) => getComputedStyle(node).getPropertyValue('--_switch-geometry-duration').trim());
  const nestedDuration = await page.getByTestId('nested-motion-switch').evaluate((node) => getComputedStyle(node).getPropertyValue('--_switch-geometry-duration').trim());
  expect(nestedDuration).toBe('137ms');
  expect(outerDuration).not.toBe(nestedDuration);

  await page.getByRole('button', { name: 'Toggle motion scheme' }).click();
  await expect(page.getByTestId('issue-theme')).toHaveAttribute('data-m3-motion-scheme', 'standard');
  await expect(page.getByTestId('nested-theme')).toHaveAttribute('data-m3-motion-scheme', 'standard');
  expect(await page.getByTestId('outer-motion-switch').evaluate((node) => getComputedStyle(node).getPropertyValue('--_switch-geometry-duration').trim())).toBe(nestedDuration);
  await page.getByRole('button', { name: 'Toggle reduced motion' }).click();
  await expect(page.getByTestId('issue-theme')).toHaveAttribute('data-m3-motion', 'reduced');

  await page.getByRole('button', { name: 'Open nested dialog' }).click();
  const nested = page.getByRole('dialog', { name: 'Nested modal' });
  await expect(nested).toBeVisible();
  const portal = await nested.evaluate((node) => {
    const host = node.closest('[data-m3-theme-portal]');
    return host && {
      mode: host.getAttribute('data-theme'),
      motionScheme: host.getAttribute('data-m3-motion-scheme'),
      shape: getComputedStyle(host).getPropertyValue('--m3-shape-medium').trim(),
    };
  });
  expect(portal).toEqual({ mode: 'dark', motionScheme: 'standard', shape: '14px' });
  await page.keyboard.press('Escape');
  await expect(nested).toHaveCount(0);
  runtime.assertClean();
});

test('ExpandableListItem exposes disclosure semantics and excludes collapsed content from focus', async ({ page }) => {
  const runtime = await openFixture(page);
  const disclosure = page.getByRole('button', { name: /Expandable account details/ });
  const target = page.getByRole('button', { name: 'Expanded focus target' });
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  await expect(target).toHaveCount(0);
  await disclosure.click();
  await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
  await expect(target).toBeVisible();
  await disclosure.click();
  await expect(target).toHaveCount(0);
  runtime.assertClean();
});

async function swipe(page: Page, direction: -1 | 1) {
  const row = page.locator('.expressive-list-reveal');
  const foreground = row.locator('.expressive-list-reveal__foreground');
  const box = await foreground.boundingBox();
  if (!box) throw new Error('Missing foreground bounds');
  const x = box.x + box.width * 0.6;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + direction * 90, y, { steps: 8 });
  await page.mouse.up();
}

for (const [scenario, sign] of [['issue-492', -1], ['issue-492-rtl', 1]] as const) {
  test(`RevealListItem swipe mirrors in ${scenario} and secondary actions stay keyboard accessible`, async ({ page }) => {
    const runtime = await openFixture(page, scenario);
    const row = page.locator('.expressive-list-reveal');
    await expect(row).not.toHaveAttribute('data-revealed', 'true');
    await swipe(page, sign);
    await expect(row).toHaveAttribute('data-revealed', 'true');
    await expect(page.getByTestId('reveal-action')).toBeVisible();
    await swipe(page, (sign * -1) as -1 | 1);
    await expect(row).not.toHaveAttribute('data-revealed', 'true');
    await expect(page.getByTestId('reveal-action')).toHaveCount(0);
    await page.getByRole('button', { name: 'Show actions' }).click();
    await expect(row).toHaveAttribute('data-revealed', 'true');
    await page.getByTestId('reveal-action').focus();
    await expect(page.getByTestId('reveal-action')).toBeFocused();
    runtime.assertClean();
  });
}

test('ReorderableList keyboard drag-and-drop reorders items and retains list accessibility', async ({ page }) => {
  const runtime = await openFixture(page);
  const list = page.getByRole('listbox', { name: 'Reorderable list' });
  const alpha = list.getByRole('option', { name: 'Alpha' });
  await alpha.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('list-order')).toHaveText('Bravo,Charlie,Alpha');
  await expect(list.getByRole('option')).toHaveCount(3);
  runtime.assertClean();
});

test('ReorderableList mouse drag-and-drop reorders items at a drop indicator', async ({ page }) => {
  const runtime = await openFixture(page);
  const list = page.getByRole('listbox', { name: 'Reorderable list' });
  const alpha = list.getByRole('option', { name: 'Alpha' });
  const charlie = list.getByRole('option', { name: 'Charlie' });
  const source = await alpha.boundingBox();
  const target = await charlie.boundingBox();
  if (!source || !target) throw new Error('Missing reorder bounds');
  const x = source.x + source.width * 0.3;
  const y = source.y + source.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y + 8, { steps: 4 });
  await page.waitForTimeout(120);
  await page.mouse.move(target.x + target.width / 2, target.y + target.height - 5, { steps: 16 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect(page.getByTestId('list-order')).toHaveText('Bravo,Charlie,Alpha');
  runtime.assertClean();
});

test('SnackbarHost enforces FIFO, promises and per-request queued cancellation inside Scaffold', async ({ page }) => {
  const runtime = await openFixture(page, 'issue-492-vi');
  await page.getByRole('button', { name: 'Queue two notifications' }).click();
  await expect(page.getByText('First queued notification')).toBeVisible();
  await expect(page.getByText('Second queued notification')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('snackbar-outcomes')).toContainText('first:action');
  await expect(page.getByText('Second queued notification')).toBeVisible();
  await page.getByRole('button', { name: 'Đóng thông báo' }).click();
  await expect(page.getByTestId('snackbar-outcomes')).toContainText('second:dismissed');

  await page.getByRole('button', { name: 'Queue two notifications' }).click();
  await page.getByRole('button', { name: 'Cancel pending snackbar' }).click();
  await expect(page.getByText('Second queued notification')).toHaveCount(0);
  await expect(page.getByTestId('snackbar-outcomes')).toContainText('second:dismissed,second:dismissed');
  runtime.assertClean();
});

test('SnackbarHost short and long durations settle with exact dismissed outcome', async ({ page }) => {
  const runtime = await openFixture(page);
  // Keep the clock frozen *before* scheduling the snackbar timeout. With an
  // installed but running clock, CI/browser scheduling between click() and
  // fastForward(3999) can consume the last millisecond and expire the toast.
  await page.clock.pauseAt(new Date('2026-08-26T12:00:00.000Z'));
  await page.getByRole('button', { name: 'Show short snackbar' }).click();
  await expect(page.getByText('Short timeout')).toBeVisible();
  await page.clock.runFor(3999);
  await expect(page.getByTestId('timed-snackbar-outcome')).toHaveText('pending');
  await page.clock.runFor(1);
  await expect(page.getByTestId('timed-snackbar-outcome')).toHaveText('dismissed');
  await page.getByRole('button', { name: 'Show long snackbar' }).click();
  await expect(page.getByText('Long timeout')).toBeVisible();
  await page.clock.runFor(9999);
  await expect(page.getByTestId('timed-snackbar-outcome')).toHaveText('pending');
  await page.clock.runFor(1);
  await expect(page.getByTestId('timed-snackbar-outcome')).toHaveText('dismissed');
  runtime.assertClean();
});

test('Picker dialogs keep drafts transactional and full-screen modal returns focus', async ({ page }) => {
  const runtime = await openFixture(page, 'issue-492-vi');
  await page.getByRole('button', { name: 'Open date dialog' }).click();
  const date = page.getByRole('dialog', { name: 'Calendar transaction' });
  await expect(date).toBeVisible();
  await date.getByRole('gridcell', { name: '27' }).last().click();
  await expect(page.getByTestId('confirmed-date')).toHaveText('2026-08-26');
  await page.keyboard.press('Escape');
  await expect(date).toHaveCount(0);
  await expect(page.getByTestId('confirmed-date')).toHaveText('2026-08-26');
  await page.getByRole('button', { name: 'Open date dialog' }).click();
  await date.getByRole('gridcell', { name: '28' }).last().click();
  await date.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByTestId('confirmed-date')).toHaveText('2026-08-28');

  await page.getByRole('button', { name: 'Open time dialog' }).click();
  const time = page.getByRole('dialog', { name: 'Clock transaction' });
  await expect(time).toBeVisible();
  await time.getByRole('button', { name: 'Chuyển sang nhập số' }).click();
  await time.getByRole('button', { name: 'Hủy' }).click();
  await expect(page.getByTestId('confirmed-time')).toHaveText('9:30');

  const launch = page.getByRole('button', { name: 'Open full screen dialog' });
  await launch.click();
  const modal = page.getByRole('dialog', { name: 'Full-screen editor' });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: 'Đóng hộp thoại' }).click();
  await expect(modal).toHaveCount(0);
  await expect(launch).toBeFocused();
  await launch.click();
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByTestId('full-saved')).toHaveText('saved');
  runtime.assertClean();
});

test('DatePickerDialog range selection is transactional and preserves Gregorian ISO strings', async ({ page }) => {
  const runtime = await openFixture(page, 'issue-492-vi');
  await page.getByRole('button', { name: 'Open date range dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Range transaction' });
  await expect(dialog).toBeVisible();
  await dialog.locator('[role="gridcell"]').filter({ hasText: /^22$/ }).click();
  await dialog.locator('[role="gridcell"]').filter({ hasText: /^25$/ }).click();
  await expect(page.getByTestId('confirmed-range')).toHaveText('2026-08-18..2026-08-20');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('confirmed-range')).toHaveText('2026-08-18..2026-08-20');

  await page.getByRole('button', { name: 'Open date range dialog' }).click();
  await dialog.locator('[role="gridcell"]').filter({ hasText: /^23$/ }).click();
  await dialog.locator('[role="gridcell"]').filter({ hasText: /^26$/ }).click();
  await dialog.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByTestId('confirmed-range')).toHaveText('2026-08-23..2026-08-26');
  runtime.assertClean();
});

test('Tooltip caret does not require ResizeObserver or MutationObserver in browser DOM', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'ResizeObserver', { value: undefined, writable: true, configurable: true });
    Object.defineProperty(window, 'MutationObserver', { value: undefined, writable: true, configurable: true });
  });
  const runtime = await openFixture(page, 'issue-492-tooltips');
  await expect(page.getByTestId('plain-caret')).toBeVisible();
  await expect(page.getByTestId('rich-caret')).toBeVisible();
  runtime.assertClean();
});

test('Switch drag commits at most once and a cancelled drag never suppresses the next independent click', async ({ page }) => {
  const runtime = await openFixture(page, 'issue-492-hardening');
  const track = page.getByTestId('drag-switch').locator('.switch__track');
  const box = await track.boundingBox();
  if (!box) throw new Error('Switch track missing');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 12, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5, y, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('switch-value')).toHaveText('on');
  await expect(page.getByTestId('switch-changes')).toHaveText('1');

  await page.mouse.move(box.x + box.width - 8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 6, y, { steps: 5 });
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.mouse.up();
  const countBeforeClick = Number(await page.getByTestId('switch-changes').textContent());
  await page.getByTestId('drag-switch').click();
  await expect(page.getByTestId('switch-changes')).toHaveText(String(countBeforeClick + 1));
  runtime.assertClean();
});

test('BottomSheet uses a stable ResizeObserver across state revisions and reconciles anchors', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.ResizeObserver;
    (window as typeof window & { __m3ObserverCount: number }).__m3ObserverCount = 0;
    window.ResizeObserver = class extends Original {
      constructor(callback: ResizeObserverCallback) {
        super(callback);
        (window as typeof window & { __m3ObserverCount: number }).__m3ObserverCount += 1;
      }
    };
  });
  const runtime = await openFixture(page, 'issue-492-hardening');
  const sheet = page.getByTestId('tracked-sheet');
  await expect(page.getByTestId('sheet-value')).toHaveText('partially-expanded');
  const created = await page.evaluate(() => (window as typeof window & { __m3ObserverCount: number }).__m3ObserverCount);
  await page.getByRole('button', { name: 'Expand tracked sheet', exact: true }).click();
  await expect(page.getByTestId('sheet-value')).toHaveText('expanded');
  await page.getByRole('button', { name: 'Partially expand tracked sheet' }).click();
  await expect(page.getByTestId('sheet-value')).toHaveText('partially-expanded');
  await page.getByRole('button', { name: 'Expand tracked sheet', exact: true }).click();
  await expect(page.getByTestId('sheet-value')).toHaveText('expanded');
  await expect(sheet).toBeVisible();
  expect(await page.evaluate(() => (window as typeof window & { __m3ObserverCount: number }).__m3ObserverCount)).toBe(created);
  runtime.assertClean();
});
