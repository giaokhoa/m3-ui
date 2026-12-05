import { expect, test, type Page } from '@playwright/test';

async function openStory(page: Page, id: string) {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`, { waitUntil: 'networkidle' });
  await expect(page.locator('#storybook-root')).toBeVisible();
}

async function field(page: Page) {
  return page.locator('.scroll-field').first();
}

test.describe('Material 3 ScrollField browser contract', () => {

  test('browser zoom keeps pointer selection aligned with the rendered pitch', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    await control.evaluate((element) => { (element as HTMLElement).style.zoom = '1.5'; });
    const [box, item] = await Promise.all([
      control.boundingBox(), control.locator('[data-offset="0"]').boundingBox(),
    ]);
    expect(item!.height).toBe(78);
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 - item!.height, { steps: 4 });
    await page.mouse.up();
    await expect(page.getByTestId('controlled-value')).toHaveText('2');
  });

  test('wheel selection does not also scroll its consumer layout', async ({ page }) => {
    await openStory(page, 'components-scrollfield--scrollable-container');
    const control = page.getByRole('spinbutton', { name: 'Minutes', exact: true });
    await control.hover();
    await page.mouse.wheel(0, 52);
    await expect(control).toHaveAttribute('aria-valuenow', '3');
    await expect.poll(() => page.getByTestId('scroll-container').evaluate((element) => element.scrollTop)).toBe(0);
  });

  test('line-mode wheel input advances one measured slot', async ({ page }) => {
    await openStory(page, 'components-scrollfield--uncontrolled');
    const control = page.getByRole('spinbutton', { name: 'Minutes', exact: true });
    await control.dispatchEvent('wheel', { deltaY: 1, deltaMode: 1, bubbles: true, cancelable: true });
    await expect(control).toHaveAttribute('aria-valuenow', '3');
  });

  test('uses a 120px frame and a 52px item pitch independent of custom height', async ({ page }) => {
    await openStory(page, 'components-scrollfield--uncontrolled');
    const control = await field(page);
    await expect(control).toHaveCSS('height', '120px');
    const pitch = () => control.evaluate((element) => {
      const center = element.querySelector<HTMLElement>('[data-offset="0"]')!.getBoundingClientRect();
      const next = element.querySelector<HTMLElement>('[data-offset="1"]')!.getBoundingClientRect();
      return next.y + next.height / 2 - center.y - center.height / 2;
    });
    await expect.poll(pitch).toBe(52);
    await control.evaluate((element) => { (element as HTMLElement).style.height = '360px'; });
    await expect.poll(pitch).toBe(52);
    const third = control.locator('[data-offset="3"]');
    await expect(third).toHaveCount(1);
    const [rootBox, thirdBox] = await Promise.all([control.boundingBox(), third.boundingBox()]);
    expect(thirdBox!.y).toBeLessThan(rootBox!.y + rootBox!.height);
  });

  test('uncontrolled starts centered and exposes current value', async ({ page }) => {
    await openStory(page, 'components-scrollfield--uncontrolled');
    const control = await field(page);
    await expect(control).toHaveAttribute('role', 'spinbutton');
    await expect(control).toHaveAttribute('data-selected-index', '2');
    await expect(control).toHaveAttribute('aria-valuetext', '02');
    const selected = control.locator('[data-selected="true"]');
    const [controlBox, selectedBox] = await Promise.all([control.boundingBox(), selected.boundingBox()]);
    expect(Math.abs(((selectedBox?.y ?? 0) + (selectedBox?.height ?? 0) / 2) - ((controlBox?.y ?? 0) + (controlBox?.height ?? 0) / 2))).toBeLessThan(1);
  });

  test('Arrow keys change exactly one option and wrap', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    await control.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('controlled-value')).toHaveText('2');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByTestId('controlled-value')).toHaveText('1');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByTestId('controlled-value')).toHaveText('5');
  });

  test('clicking adjacent option selects it once', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    await control.locator('[data-offset="1"]').click();
    await expect(page.getByTestId('controlled-value')).toHaveText('2');
    await expect(page.getByTestId('selection-changes')).toHaveText('2');
    await expect(page.getByTestId('click-count')).toHaveText('1');
  });

  test('wheel settles to nearest item', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    await control.hover();
    await page.mouse.wheel(0, 52);
    await expect.poll(async () => page.getByTestId('controlled-value').textContent()).toBe('2');
  });

  test('pointer drag settles and keeps selected row centered', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    const box = await control.boundingBox();
    if (!box) throw new Error('ScrollField missing');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 52, { steps: 5 });
    await page.mouse.up();
    await expect(page.getByTestId('controlled-value')).toHaveText('2');
    const selected = control.locator('[data-selected="true"]');
    await expect.poll(async () => {
      const [currentBox, selectedBox] = await Promise.all([control.boundingBox(), selected.boundingBox()]);
      return Math.abs(selectedBox!.y + selectedBox!.height / 2 - currentBox!.y - currentBox!.height / 2);
    }).toBeLessThan(1);
  });

  test('disabled control is not focusable or interactive', async ({ page }) => {
    await openStory(page, 'components-scrollfield--disabled');
    const control = await field(page);
    await expect(control).toHaveAttribute('aria-disabled', 'true');
    await expect(control).toHaveAttribute('tabindex', '-1');
    await control.hover();
    await page.mouse.wheel(0, 100);
    await expect(control).toHaveAttribute('data-selected-index', '3');
  });

  test('custom labels expose accessible current value', async ({ page }) => {
    await openStory(page, 'components-scrollfield--custom-labels');
    const control = await field(page);
    await expect(control).toHaveAttribute('aria-label', 'Planet');
    await expect(control).toHaveAttribute('aria-valuetext', 'Planet Venus');
  });

  test('resize keeps snap center and renders newly visible neighbors', async ({ page }) => {
    await openStory(page, 'components-scrollfield--long-labels');
    const control = await field(page);
    await control.evaluate((element) => { (element as HTMLElement).style.height = '260px'; });
    const selected = control.locator('[data-selected="true"]');
    await expect.poll(async () => {
      const [a, b] = await Promise.all([control.boundingBox(), selected.boundingBox()]);
      return Math.abs(((b?.y ?? 0) + (b?.height ?? 0) / 2) - ((a?.y ?? 0) + (a?.height ?? 0) / 2));
    }).toBeLessThan(1);
    await expect(control.locator('[data-offset="3"]')).toHaveCount(1);
  });

  test('custom height keeps wheel and drag picking on the fixed slot pitch', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    await control.evaluate((element) => { (element as HTMLElement).style.height = '360px'; });
    await control.hover();
    await page.mouse.wheel(0, 52);
    await expect(page.getByTestId('controlled-value')).toHaveText('2');
    const box = await control.boundingBox();
    if (!box) throw new Error('ScrollField missing');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 52, { steps: 4 });
    await page.mouse.up();
    await expect(page.getByTestId('controlled-value')).toHaveText('3');
    await expect(page.getByTestId('selection-changes')).toHaveText('2,3');
  });

  test('controlled rejection never advances a hidden optimistic value or duplicates click callbacks', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled-rejection');
    const control = page.getByRole('spinbutton', { name: 'Locked minutes' });
    await control.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(control).toHaveAttribute('aria-valuenow', '1');
    await expect(page.getByTestId('selection-changes')).toHaveText('2,2,');
    await control.locator('[data-offset="1"]').click();
    await expect(page.getByTestId('selection-changes')).toHaveText('2,2,2,');
  });

  test('disabling a field cancels a pending wheel selection', async ({ page }) => {
    await openStory(page, 'components-scrollfield--disable-during-interaction');
    const control = page.getByRole('spinbutton', { name: 'Minutes' });
    await page.evaluate(() => {
      document.querySelector('.scroll-field')!.dispatchEvent(
        new WheelEvent('wheel', { deltaY: 52, bubbles: true, cancelable: true }),
      );
      document.querySelector<HTMLButtonElement>('#storybook-root button')!.click();
    });
    await expect(control).toHaveAttribute('aria-disabled', 'true');
    await page.waitForTimeout(150);
    await expect(control).toHaveAttribute('aria-valuenow', '2');
  });

  test('pointer cancellation restores the selected center without changing the value', async ({ page }) => {
    await openStory(page, 'components-scrollfield--controlled');
    const control = page.getByTestId('scroll-field');
    const box = await control.boundingBox();
    if (!box) throw new Error('ScrollField missing');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 45, { steps: 4 });
    await control.dispatchEvent('pointercancel', { pointerId: 1, isPrimary: true });
    await page.mouse.up();
    await expect(page.getByTestId('controlled-value')).toHaveText('1');
    await expect(page.getByTestId('selection-changes')).toHaveText('');
    await expect.poll(async () => {
      const selected = await control.locator('[data-offset="0"]').boundingBox();
      return Math.abs(selected!.y + selected!.height / 2 - box.y - box.height / 2);
    }).toBeLessThan(1);
  });

  test('large custom content overflows its fixed slot while the viewport clips partial neighbors', async ({ page }) => {
    await openStory(page, 'components-scrollfield--tall-custom-content');
    const control = page.getByRole('spinbutton', { name: 'Large collection' });
    const item = control.locator('[data-offset="0"]');
    await expect(item).toHaveCSS('height', '52px');
    await expect(page.getByTestId('selected-custom-content')).toHaveCSS('height', '80px');
    expect(await control.locator('[data-scroll-field-item]').count()).toBeLessThan(20);
    await control.evaluate((element) => { (element as HTMLElement).style.height = '120px'; });
    const [rootBox, nextBox] = await Promise.all([
      control.boundingBox(), control.locator('[data-offset="1"]').boundingBox(),
    ]);
    expect(nextBox!.y).toBeLessThan(rootBox!.y + rootBox!.height);
    expect(nextBox!.y + nextBox!.height).toBeGreaterThan(rootBox!.y + rootBox!.height);
    await expect(control).toHaveCSS('overflow', 'hidden');
  });

  test('RTL changes visual direction without reversing vertical keyboard selection', async ({ page }) => {
    await openStory(page, 'components-scrollfield--rtl');
    const control = page.getByRole('spinbutton', { name: 'RTL minutes' });
    await expect(control).toHaveCSS('direction', 'rtl');
    await control.focus();
    await page.keyboard.press('ArrowDown');
    await expect(control).toHaveAttribute('aria-valuenow', '3');
    await page.keyboard.press('ArrowUp');
    await expect(control).toHaveAttribute('aria-valuenow', '2');
  });

  test('reduced motion still settles without transition dependency', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-scrollfield--reduced-motion');
    const control = await field(page);
    await control.focus();
    await page.keyboard.press('ArrowDown');
    await expect(control).toHaveAttribute('data-selected-index', '5');
    expect(await control.locator('[data-selected="true"]').evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s');
  });
});
