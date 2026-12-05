import { expect, test } from '@playwright/test';
import { openStory } from '../test-support/story';

test('discrete slider emits exact integers in user value space throughout a drag', async ({ page }) => {
  await openStory(page, 'material-runtime-review--slider-integer-steps');
  const track = (await page.locator('.slider__track').boundingBox())!;
  await page.mouse.move(track.x, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width, track.y + track.height / 2, { steps: 70 });
  await page.mouse.up();
  const emitted = JSON.parse((await page.getByTestId('emitted-values').textContent())!);
  expect([...new Set(emitted)]).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  await expect(page.getByTestId('committed-value')).toHaveText('16');
  await expect(page.getByRole('slider', { name: 'Integer steps' })).toHaveValue('16');
});

test('taps separate thumbs after a range drag makes their values coincide', async ({ page }) => {
  await openStory(page, 'material-runtime-review--slider-overlap');
  const minimum = page.getByRole('slider', { name: 'Range minimum' });
  const maximum = page.getByRole('slider', { name: 'Range maximum' });
  await expect(page.getByRole('slider')).toHaveCount(2);
  const track = (await page.locator('.slider__track').boundingBox())!;
  await page.mouse.move(track.x + track.width * 0.5, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width, track.y + track.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(minimum).toHaveValue('80');
  await expect(maximum).toHaveValue('80');
  await page.mouse.click(track.x + track.width * 0.9, track.y + track.height / 2);
  await expect(minimum).toHaveValue('80');
  await expect(maximum).toHaveValue('90');
  await page.mouse.click(track.x + track.width * 0.7, track.y + track.height / 2);
  await expect(minimum).toHaveValue('70');
  await expect(maximum).toHaveValue('90');
  await expect(minimum).toHaveAttribute('max', '90');
  await expect(maximum).toHaveAttribute('min', '70');
});

test('a touch drag inside a horizontal scroller changes the thumb without scrolling its parent', async ({ page }) => {
  await openStory(page, 'material-runtime-review--slider-inside-scroller');
  const scroller = page.getByTestId('horizontal-scroller');
  const track = (await page.locator('.slider__track').boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = track.x + track.width - 1, y = track.y + track.height / 2;
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 120, y }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const end = page.getByRole('slider', { name: 'Scrolled maximum' });
  await expect.poll(async () => Number(await end.inputValue())).toBeLessThan(100);
  expect(await scroller.evaluate((element) => element.scrollLeft)).toBe(0);
  await expect(page.getByRole('slider', { name: 'Scrolled minimum' })).toHaveValue('0');
  await session.detach();
});

for (const family of ['tooltip', 'rich-tooltip']) {
  test(`${family} carets stay within the straight edge between rounded corners`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 240 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, `material-runtime-review--${family}-corners`);
    await page.mouse.move(180, 120);
    for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
      await page.getByRole('button', { name: corner, exact: true }).hover();
      const tooltip = page.getByTestId(`corner-${corner}`);
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveAttribute('data-placement', corner.startsWith('top') ? 'bottom' : 'top');
      const box = (await tooltip.boundingBox())!;
      const radius = await tooltip.evaluate((element) => parseFloat(getComputedStyle(element).borderTopLeftRadius));
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
      await expect.poll(async () => {
        const surface = (await tooltip.boundingBox())!;
        const arrow = (await tooltip.locator('.tooltip-caret').boundingBox())!;
        return Math.min(arrow.x - surface.x, surface.x + surface.width - arrow.x - arrow.width);
      }).toBeGreaterThanOrEqual(radius - 0.5);
      await page.mouse.move(corner.endsWith('left') ? 359 : 1, 120);
      await expect(tooltip).toBeHidden();
    }
  });
}

for (const family of ['tooltip', 'rich-tooltip']) {
  test(`${family} side carets also avoid rounded viewport corners`, async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 320 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, `material-runtime-review--${family}-corner-sides`);
    await page.mouse.move(240, 160);
    for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
      await page.getByRole('button', { name: corner, exact: true }).hover();
      const tooltip = page.getByTestId(`corner-${corner}`);
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveAttribute('data-placement', corner.endsWith('left') ? 'right' : 'left');
      const box = (await tooltip.boundingBox())!;
      const radius = await tooltip.evaluate((element) => parseFloat(getComputedStyle(element).borderTopLeftRadius));
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(320);
      await expect.poll(async () => {
        const surface = (await tooltip.boundingBox())!;
        const arrow = (await tooltip.locator('.tooltip-caret').boundingBox())!;
        return Math.min(arrow.y - surface.y, surface.y + surface.height - arrow.y - arrow.height);
      }).toBeGreaterThanOrEqual(radius - 0.5);
      await page.mouse.move(corner.endsWith('left') ? 479 : 1, 160);
      await expect(tooltip).toBeHidden();
    }
  });
}

test('tooltip corner clearance follows CSS shape overrides and preserves an explicit RAC boundary', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 240 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [story, inset] of [['tooltip-corner-shape', 8], ['tooltip-corner-override', 20]] as const) {
    await openStory(page, `material-runtime-review--${story}`);
    await page.mouse.move(180, 120);
    await page.getByRole('button', { name: 'top-left', exact: true }).hover();
    const tooltip = page.getByTestId('corner-top-left');
    await expect(tooltip).toBeVisible();
    await expect.poll(async () => {
      const box = (await tooltip.boundingBox())!;
      const caret = (await tooltip.locator('.tooltip-caret').boundingBox())!;
      return caret.x - box.x;
    }).toBeCloseTo(inset, 1);
  }
});

for (const motion of ['no-preference', 'reduce'] as const) {
  test(`wavy progress keeps finite geometry and explicit mode semantics with ${motion} motion`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: motion });
    await openStory(page, 'material-runtime-review--wavy-modes');
    const bars = page.getByRole('progressbar');
    await expect(bars).toHaveCount(2);
    const check = async (value?: string) => {
      for (const bar of await bars.all()) {
        if (value === undefined) await expect(bar).not.toHaveAttribute('aria-valuenow');
        else await expect(bar).toHaveAttribute('aria-valuenow', value);
        await expect(bar).toHaveAttribute('aria-valuemin', '10');
        await expect(bar).toHaveAttribute('aria-valuemax', '20');
        const geometry = await bar.locator('svg').evaluateAll((svgs) => ({
          hidden: svgs.every((svg) => svg.getAttribute('aria-hidden') === 'true'),
          attributes: svgs.flatMap((svg) => [svg, ...svg.querySelectorAll('*')])
            .flatMap((node) => [...node.attributes].map((attribute) => attribute.value)).join(' '),
          bounds: svgs.flatMap((svg) => [...svg.querySelectorAll<SVGGraphicsElement>('path, circle, line, rect')])
            .map((shape) => {
              const box = shape.getBBox();
              return [box.x, box.y, box.width, box.height];
            }),
        }));
        expect(geometry.hidden).toBe(true);
        expect(geometry.attributes).not.toMatch(/NaN|Infinity/);
        expect(geometry.bounds.length).toBeGreaterThan(0);
        expect(geometry.bounds.flat().every(Number.isFinite)).toBe(true);
        if (motion === 'reduce') await expect(bar.locator('animate')).toHaveCount(0);
      }
    };
    await check('10');
    for (const [action, value] of [
      ['Unknown progress', undefined], ['Known progress', '15'],
      ['Invalid progress', '10'], ['Complete progress', '20'],
      ['Unknown progress', undefined], ['Known progress', '15'],
    ] as const) {
      await page.getByRole('button', { name: action, exact: true }).click();
      await check(value);
    }
    expect(errors).toEqual([]);
  });
}

test('TextField affixes and placeholder can appear, disappear and reappear while focused', async ({ page }) => {
  await openStory(page, 'material-runtime-review--text-field-live-decoration');
  const toggle = page.getByRole('button', { name: 'Toggle decoration' });
  for (const [index, name] of [[0, 'Filled amount'], [1, 'Outlined amount']] as const) {
    const field = page.getByRole('textbox', { name, exact: true });
    await field.focus();
    await expect(page.getByTestId(`prefix-${index}`)).toHaveCount(0);
    for (const present of [true, false, true, false]) {
      await toggle.click();
      await expect(field).toBeFocused();
      if (present) {
        await expect(page.getByTestId(`prefix-${index}`)).toBeVisible();
        await expect(page.getByTestId(`suffix-${index}`)).toBeVisible();
        await expect(field).toHaveAttribute('placeholder', 'Enter amount');
        await expect(page.locator('.text-field').nth(index).locator('.text-field__prefix')).toHaveCSS('opacity', '1');
        await expect(page.locator('.text-field').nth(index).locator('.text-field__suffix')).toHaveCSS('opacity', '1');
        await expect.poll(() => field.evaluate((element) => getComputedStyle(element, '::placeholder').opacity)).toBe('1');
      } else {
        await expect(page.getByTestId(`prefix-${index}`)).toHaveCount(0);
        await expect(page.getByTestId(`suffix-${index}`)).toHaveCount(0);
        await expect(field).not.toHaveAttribute('placeholder', 'Enter amount');
      }
      await expect(field).toHaveValue('');
    }
  }
  await expect(page.locator('.text-field--outlined .text-field__container')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('canonical full and none shapes and caller overrides remain available through public Surface props', async ({ page }) => {
  await openStory(page, 'material-runtime-review--shape-capability');
  await expect(page.getByTestId('full-shape')).toHaveCSS('border-radius', '9999px');
  await expect(page.getByTestId('none-shape')).toHaveCSS('border-radius', '0px');
  await expect(page.getByTestId('custom-shape')).toHaveCSS('border-radius', '10px');
  await expect(page.getByTestId('live-shape')).toHaveCSS('border-radius', '0px');
  await page.getByRole('button', { name: 'Toggle shape' }).click();
  await expect(page.getByTestId('live-shape')).toHaveCSS('border-radius', '9999px');
  await page.getByRole('button', { name: 'Toggle shape' }).click();
  await expect(page.getByTestId('live-shape')).toHaveCSS('border-radius', '0px');
});

test('public controls preserve live accessible descriptions, labels and TextField supporting text', async ({ page }) => {
  await openStory(page, 'material-runtime-review--accessible-descriptions');
  const controls = [
    { locator: page.getByRole('button', { name: 'Save changes', exact: true }), name: 'Save changes' },
    { locator: page.getByRole('button', { name: 'Open details', exact: true }), name: 'Open details' },
    { locator: page.getByRole('checkbox', { name: 'Receive updates', exact: true }), name: 'Receive updates' },
    { locator: page.getByRole('switch', { name: 'Enable alerts', exact: true }), name: 'Enable alerts' },
    { locator: page.getByRole('slider', { name: 'Playback volume', exact: true }), name: 'Playback volume' },
    { locator: page.getByRole('slider', { name: 'Media position', exact: true }), name: 'Media position' },
    { locator: page.getByRole('slider', { name: 'Fine adjustment Playback speed', exact: true }), name: 'Fine adjustment Playback speed' },
    { locator: page.getByRole('slider', { name: 'Range start Playback range', exact: true }), name: 'Range start Playback range' },
    { locator: page.getByRole('slider', { name: 'Range end Playback range', exact: true }), name: 'Range end Playback range' },
    { locator: page.getByRole('textbox', { name: 'Short note', exact: true }), name: 'Short note', helper: 'Short note helper' },
    { locator: page.getByRole('textbox', { name: 'Long note', exact: true }), name: 'Long note', helper: 'Long note helper' },
  ];
  const check = async (description: string, linked: boolean) => {
    for (const { locator, name, helper } of controls) {
      await expect(locator).toHaveAccessibleName(name);
      await expect(locator).toHaveAccessibleDescription([helper, linked ? description : undefined].filter(Boolean).join(' '));
      const ids = (await locator.getAttribute('aria-describedby') ?? '').split(/\s+/);
      expect(ids.includes('runtime-control-description')).toBe(linked);
    }
  };
  await expect(page.getByRole('textbox', { name: 'Short note' })).toHaveJSProperty('tagName', 'INPUT');
  await expect(page.getByRole('textbox', { name: 'Long note' })).toHaveJSProperty('tagName', 'TEXTAREA');
  await check('Applies to this example.', true);
  await page.getByRole('button', { name: 'Update description', exact: true }).click();
  await check('Updated explanation.', true);
  await page.getByRole('button', { name: 'Remove description', exact: true }).click();
  await expect(page.locator('#runtime-control-description')).toHaveCount(0);
  await check('', false);
  await page.getByRole('button', { name: 'Restore description', exact: true }).click();
  await check('Updated explanation.', true);
});
