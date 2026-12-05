import { expect, test, type Page } from '@playwright/test';

async function openStory(page: Page, id: string) {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { await document.fonts.ready; });
  await expect(page.locator('#storybook-root')).toBeVisible();
}

function close(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThan(0.8);
}

test.describe('Material 3 TimePicker shared interaction contract', () => {

  test('controlled active field follows external updates without duplicate selection events', async ({ page }) => {
    await openStory(page, 'components-timepicker--controlled-selection');
    const group = page.getByRole('radiogroup', { name: 'Hour or minute', exact: true });
    const hour = group.getByRole('radio', { name: 'Hour: 00', exact: true });
    const minute = group.getByRole('radio', { name: 'Minute: 00', exact: true });
    await expect(minute).toBeChecked();
    await minute.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(hour).toBeChecked();
    await expect(page.getByTestId('selection-changes')).toHaveText('hour');
    await page.keyboard.press('ArrowRight');
    await expect(minute).toBeChecked();
    await page.getByRole('button', { name: 'Select hour externally' }).click();
    await expect(hour).toBeChecked();
    await expect(page.getByTestId('selection-changes')).toHaveText('hour,minute');
    await expect(group.getByRole('radio')).toHaveCount(2);
  });

  test('radio labels inherit provider messages and numbers while numeric order stays LTR', async ({ page }) => {
    await openStory(page, 'components-timepicker--localized-selection');
    const group = page.getByRole('radiogroup', { name: 'حدد الحقل', exact: true });
    const values = await page.evaluate(() => {
      const format = new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2 });
      return [format.format(8), format.format(10)];
    });
    const hour = group.getByRole('radio', { name: `ساعة: ${values[0]}`, exact: true });
    const minute = group.getByRole('radio', { name: `دقيقة: ${values[1]}`, exact: true });
    await expect(hour).toBeChecked();
    await expect(group).toHaveCSS('direction', 'ltr');
    const labels = group.locator('.time-picker__time-selector');
    const [hourBox, minuteBox] = await Promise.all([labels.first().boundingBox(), labels.nth(1).boundingBox()]);
    expect(hourBox!.x + hourBox!.width).toBeLessThan(minuteBox!.x);
    await hour.focus();
    await page.keyboard.press('ArrowRight');
    await expect(minute).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Minute dial' })).toBeVisible();
  });

  test('hour and minute form one labeled radio group with a single tab stop', async ({ page }) => {
    await openStory(page, 'components-timepicker--midnight');
    const group = page.getByRole('radiogroup', { name: 'Hour or minute', exact: true });
    await expect(group).toBeVisible();
    const hour = group.getByRole('radio', { name: 'Hour: 12', exact: true });
    const minute = group.getByRole('radio', { name: 'Minute: 00', exact: true });
    await expect(hour).toBeChecked();
    await expect(minute).not.toBeChecked();
    await page.keyboard.press('Tab');
    await expect(hour).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(minute).toBeChecked();
    await expect(minute).toBeFocused();
    await expect(page.getByRole('slider', { name: 'Minute dial' })).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(hour).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Hour dial' })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'AM', exact: true })).toBeFocused();
  });

  test('hour/minute and period controls reuse RAC + shared Ripple hover/press state', async ({ page }) => {
    await openStory(page, 'components-timepicker--midnight');
    const hour = page.locator('.time-picker__time-selector').first();
    await hour.hover();
    await expect(hour).toHaveAttribute('data-hovered');
    await expect(hour.locator('.ripple')).toHaveAttribute('data-hovered');

    const box = await hour.boundingBox();
    await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
    await page.mouse.down();
    await expect(hour).toHaveAttribute('data-pressed');
    await expect(hour.locator('.ripple__wave')).toHaveCount(1);
    await page.mouse.up();

    await expect(page.getByRole('radio', { name: 'PM' })).toHaveCount(1);
    const pm = page.locator('.time-picker__period-button', { hasText: 'PM' });
    await pm.hover();
    await expect(pm).toHaveAttribute('data-hovered');
    await expect(pm.locator('.ripple')).toHaveAttribute('data-hovered');
  });

  test('standard and vibrant layouts keep Compose display/dial gaps and trailing space', async ({ page }) => {
    await openStory(page, 'components-timepicker--midnight');
    let root = page.locator('.time-picker');
    let selectors = root.locator('.time-picker__selectors');
    let dial = root.locator('.time-picker__dial');
    let [rootBox, selectorBox, dialBox] = await Promise.all([
      root.boundingBox(), selectors.boundingBox(), dial.boundingBox(),
    ]);
    close((dialBox?.y ?? 0) - ((selectorBox?.y ?? 0) + (selectorBox?.height ?? 0)), 36);
    close((rootBox?.y ?? 0) + (rootBox?.height ?? 0) - ((dialBox?.y ?? 0) + (dialBox?.height ?? 0)), 24);

    await openStory(page, 'components-timepicker--horizontal');
    selectors = page.locator('.time-picker__selectors');
    dial = page.locator('.time-picker__dial');
    [selectorBox, dialBox] = await Promise.all([selectors.boundingBox(), dial.boundingBox()]);
    close((dialBox?.x ?? 0) - ((selectorBox?.x ?? 0) + (selectorBox?.width ?? 0)), 36);

    await openStory(page, 'components-timepicker--vibrant');
    root = page.locator('.time-picker');
    selectors = root.locator('.time-picker__selectors');
    dial = root.locator('.time-picker__dial');
    [rootBox, selectorBox, dialBox] = await Promise.all([
      root.boundingBox(), selectors.boundingBox(), dial.boundingBox(),
    ]);
    close((selectorBox?.y ?? 0) - (rootBox?.y ?? 0), 12);
    close((dialBox?.y ?? 0) - ((selectorBox?.y ?? 0) + (selectorBox?.height ?? 0)), 12);
    close((rootBox?.y ?? 0) + (rootBox?.height ?? 0) - ((dialBox?.y ?? 0) + (dialBox?.height ?? 0)), 12);
  });

  test('TimeInput period selector is 52x72 and aligns with the 72px fields', async ({ page }) => {
    await openStory(page, 'components-timepicker--input');
    const period = page.getByRole('radiogroup', { name: 'AM or PM' });
    const hour = page.getByRole('textbox', { name: 'Hour' });
    const periodBox = await period.boundingBox();
    const hourBox = await hour.boundingBox();
    expect(periodBox?.width).toBe(52);
    expect(periodBox?.height).toBe(72);
    expect(hourBox?.height).toBe(72);
    expect(periodBox?.y).toBe(hourBox?.y);
  });
});