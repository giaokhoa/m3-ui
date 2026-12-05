import { expect, test, type Locator } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

async function visibleFrame(locator: Locator) {
  return locator.evaluate((node) => {
    const bounds = node.getBoundingClientRect();
    return {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      opacity: getComputedStyle(node).opacity,
    };
  });
}

for (const scenario of ['layout', 'layout-adapter']) {
  test(`${scenario}: an abandoned scaffold render cannot change the committed pane or drag-handle frame`, async ({ page }) => {
    const runtime = installBrowserRuntimeGuard(page);
    await page.goto(`/?scenario=${scenario}`);
    await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
    await page.getByRole('button', { name: 'Seek to midpoint' }).click();
    const handle = page.getByRole('button', { name: 'Pane expansion drag handle' });
    const pane = page.getByRole('region', { name: 'Primary pane' });
    await expect(handle).toBeVisible();
    const input = page.getByRole('textbox', { name: 'Retained pane input' });
    await input.fill('Retained while interrupted');
    const before = { handle: await visibleFrame(handle), pane: await visibleFrame(pane) };
    const attempted = page.waitForEvent('console', {
      predicate: (message) => message.text() === 'Layout fixture suspended after scaffold render',
    });
    await page.getByRole('button', { name: 'Start suspended resize' }).click();
    await attempted;
    await expect(page.getByTestId('layout-pending')).toHaveText('pending');
    expect({ handle: await visibleFrame(handle), pane: await visibleFrame(pane) }).toEqual(before);
    await page.getByRole('button', { name: 'Cancel resize' }).click();
    await expect(page.getByTestId('layout-pending')).toHaveText('ready');
    expect({ handle: await visibleFrame(handle), pane: await visibleFrame(pane) }).toEqual(before);
    await expect(input).toHaveValue('Retained while interrupted');
    runtime.assertClean();
  });
}
