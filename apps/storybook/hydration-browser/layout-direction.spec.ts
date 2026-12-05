import { expect, test, type Locator } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

async function paneGeometry(scaffold: Locator) {
  return scaffold.evaluate((root) => {
    const bounds = root.getBoundingClientRect();
    const pane = (role: 'primary' | 'secondary') => {
      const node = root.querySelector<HTMLElement>(`[data-pane-role="${role}"]`)!;
      const rect = node.getBoundingClientRect();
      return { left: rect.left - bounds.left, width: rect.width };
    };
    return {
      width: bounds.width,
      height: bounds.height,
      direction: getComputedStyle(root).direction,
      primary: pane('primary'),
      secondary: pane('secondary'),
    };
  });
}

for (const [scenario, override] of [
  ['layout-direction', undefined],
  ['layout-direction-wrapper', 'native wrapper direction'],
  ['layout-direction-explicit', 'scaffold dir'],
  ['layout-direction-style', 'scaffold style.direction'],
] as const) {
  test(override ? `live locale changes preserve ${override}` : 'live inherited locale changes mirror pane geometry without resize', async ({ page }) => {
    const runtime = installBrowserRuntimeGuard(page);
    await page.goto(`/?scenario=${scenario}`);
    await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
    const scaffold = page.getByTestId('direction-scaffold');
    const input = page.getByRole('textbox', { name: 'Retained direction input' });
    await input.fill('Retained value');
    const originalInput = await input.elementHandle();
    const initial = await paneGeometry(scaffold);
    expect(initial.direction).toBe('ltr');
    expect(initial.primary.left).toBe(0);
    expect(initial.primary.width).toBeGreaterThan(0);
    expect(initial.secondary.left).toBeGreaterThan(initial.primary.left);
    expect(initial.secondary.width).toBeGreaterThan(0);

    const geometryEvents = await page.evaluateHandle(() => {
      const counts = { resize: 0, scroll: 0 };
      window.addEventListener('resize', () => { counts.resize += 1; });
      window.addEventListener('scroll', () => { counts.scroll += 1; }, true);
      return counts;
    });
    const mirrored = {
      ...initial,
      direction: 'rtl',
      primary: { ...initial.primary, left: initial.width - initial.primary.left - initial.primary.width },
      secondary: { ...initial.secondary, left: initial.width - initial.secondary.left - initial.secondary.width },
    };

    await page.getByRole('button', { name: 'Arabic layout' }).click();
    await expect.poll(() => scaffold.evaluate((node) => node.closest('[data-m3-ui]')?.getAttribute('lang'))).toBe('ar-EG');
    await expect.poll(() => paneGeometry(scaffold)).toEqual(override ? initial : mirrored);
    await expect(input).toHaveValue('Retained value');
    expect(await input.evaluate((node, before) => node === before, originalInput)).toBe(true);

    await page.getByRole('button', { name: 'English layout' }).click();
    await expect.poll(() => scaffold.evaluate((node) => node.closest('[data-m3-ui]')?.getAttribute('lang'))).toBe('en-US');
    await expect.poll(() => paneGeometry(scaffold)).toEqual(initial);
    await expect(input).toHaveValue('Retained value');
    expect(await input.evaluate((node, before) => node === before, originalInput)).toBe(true);
    expect(await geometryEvents.jsonValue()).toEqual({ resize: 0, scroll: 0 });
    await geometryEvents.dispose();
    runtime.assertClean();
  });
}
