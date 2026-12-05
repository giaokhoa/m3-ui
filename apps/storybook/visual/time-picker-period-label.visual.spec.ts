import { expect, test, type Locator, type Page } from '@playwright/test';

async function openSizingStory(page: Page) {
  await page.goto('/iframe.html?id=components-timepicker--period-label-sizing&viewMode=story', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

async function textGeometry(control: Locator) {
  return control.evaluate((element) => {
    const label = element.querySelector('.time-picker__period-label')!;
    const textNode = document.createTreeWalker(label, NodeFilter.SHOW_TEXT).nextNode()!;
    const range = document.createRange();
    range.selectNodeContents(textNode);
    const text = range.getBoundingClientRect();
    const frame = element.getBoundingClientRect();
    const style = getComputedStyle(textNode.parentElement!);
    return {
      overflow: Math.max(0, frame.left - text.left, text.right - frame.right, frame.top - text.top, text.bottom - frame.bottom),
      fontSize: Number.parseFloat(style.fontSize),
      whiteSpace: style.whiteSpace,
      text: textNode.textContent,
      width: frame.width,
    };
  });
}

async function expectLabelsFit(examples: Locator) {
  for (const control of await examples.locator('.time-picker__period-button').all()) {
    await expect.poll(async () => (await textGeometry(control)).overflow).toBeLessThanOrEqual(1);
    expect((await textGeometry(control)).whiteSpace).toBe('nowrap');
  }
}

async function periodNames(page: Page, locale: string) {
  return page.evaluate((value) => {
    const format = new Intl.DateTimeFormat(value, { hour: 'numeric', hour12: true, timeZone: 'UTC' });
    return [1, 13].map((hour) => format.formatToParts(new Date(Date.UTC(2000, 0, 1, hour)))
      .find((part) => part.type === 'dayPeriod')!.value);
  }, locale);
}

test.describe('TimePicker period label fit', () => {
  test('text-only enlargement keeps full AM/PM text inside fixed radio targets', async ({ page }) => {
    await openSizingStory(page);
    const examples = page.getByTestId('period-label-examples');
    const controls = examples.locator('.time-picker__period-button');
    const widths = await controls.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
    await page.getByRole('button', { name: 'Enlarge text only', exact: true }).click();
    await expectLabelsFit(examples);
    expect(await controls.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width))).toEqual(widths);
    await expect(controls.first()).toHaveCSS('padding-inline-start', '4px');
    await expect(controls.first()).toHaveCSS('padding-inline-end', '4px');
  });

  test('wide Intl day-period labels fit without abbreviating their accessible names', async ({ page }) => {
    await openSizingStory(page);
    const examples = page.getByTestId('period-label-examples');
    const groups = examples.locator('.time-picker__period');
    for (const [button, locale] of [['Nepali', 'ne-NP'], ['Lao', 'lo-LA'], ['Assamese', 'as-IN']]) {
      await page.getByRole('button', { name: button, exact: true }).click();
      const [am, pm] = await periodNames(page, locale);
      for (const group of await groups.all()) {
        await expect(group.getByRole('radio', { name: am, exact: true })).toBeChecked();
        await expect(group.getByRole('radio', { name: pm, exact: true })).not.toBeChecked();
      }
      await expectLabelsFit(examples);
    }
    await page.getByRole('button', { name: 'Enlarge text only', exact: true }).click();
    await expectLabelsFit(examples);
  });

  test('requested typography is restored when it fits and inherited sizes remain finite', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openSizingStory(page);
    const examples = page.getByTestId('period-label-examples');
    const controls = examples.locator('.time-picker__period-button');
    for (const control of await controls.all()) {
      expect((await textGeometry(control)).fontSize).toBe(16);
    }
    await page.getByRole('button', { name: 'Enlarge text only', exact: true }).click();
    await expectLabelsFit(examples);
    await page.getByRole('button', { name: 'Reset text size', exact: true }).click();
    for (const control of await controls.all()) {
      await expect.poll(async () => (await textGeometry(control)).fontSize).toBe(16);
    }
    await page.getByRole('button', { name: 'Inherit text size', exact: true }).click();
    await expectLabelsFit(examples);
    for (const control of await controls.all()) {
      expect(Number.isFinite((await textGeometry(control)).fontSize)).toBe(true);
    }
    expect(errors).toEqual([]);
  });

  test('RTL and disabled groups preserve full names, checked state and native keyboard selection', async ({ page }) => {
    await openSizingStory(page);
    await page.getByRole('button', { name: 'Hebrew', exact: true }).click();
    await page.getByRole('button', { name: 'Enlarge text only', exact: true }).click();
    const input = page.getByTestId('period-standard-input');
    await expect(input).toHaveAttribute('dir', 'rtl');
    const [am, pm] = await periodNames(page, 'he-IL');
    const group = input.getByRole('radiogroup', { name: 'AM or PM', exact: true });
    await group.getByRole('radio', { name: am, exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(group.getByRole('radio', { name: pm, exact: true })).toBeFocused();
    await expect(group.getByRole('radio', { name: pm, exact: true })).toBeChecked();
    await page.getByRole('button', { name: 'Toggle disabled', exact: true }).click();
    await expect(group.getByRole('radio', { name: am, exact: true })).toBeDisabled();
    await expect(group.getByRole('radio', { name: pm, exact: true })).toBeDisabled();
    const box = await group.locator('.time-picker__period-button').first().boundingBox();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(group.getByRole('radio', { name: pm, exact: true })).toBeChecked();
    await expectLabelsFit(page.getByTestId('period-label-examples'));
  });
});
