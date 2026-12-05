import { expect, test } from '@playwright/test';
import { openStory } from '../test-support/story';

test('decorative track icon fits the active medium track without changing slider semantics', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon');
  const slider = page.getByRole('slider', { name: 'Media volume' });
  const icon = page.getByTestId('slider-track-icon');
  await expect(icon).toBeVisible();
  const iconBox = (await icon.boundingBox())!;
  const trackBox = (await page.locator('.slider__track').boundingBox())!;
  expect(iconBox.width).toBe(24);
  expect(iconBox.height).toBe(24);
  expect(iconBox.x - trackBox.x).toBeCloseTo(10, 1);
  await expect(page.getByRole('img')).toHaveCount(0);
  await expect(slider).toHaveValue('60');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('61');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'After slider' })).toBeFocused();
});

test('short active track moves the icon past the handle and restores it as the value grows', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon');
  const slider = page.getByRole('slider', { name: 'Media volume' });
  const icon = page.getByTestId('slider-track-icon');
  await slider.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('3');
  await expect.poll(async () => {
    const iconBox = (await icon.boundingBox())!;
    const handleBox = (await page.locator('.slider__handle-nub').boundingBox())!;
    return iconBox.x - handleBox.x - handleBox.width;
  }).toBeCloseTo(16, 1);
  await expect(icon).toHaveCSS('color', 'rgb(73, 69, 79)');
  await page.keyboard.press('End');
  await expect(slider).toHaveValue('100');
  await expect.poll(async () => {
    const iconBox = (await icon.boundingBox())!;
    const trackBox = (await page.locator('.slider__track').boundingBox())!;
    return iconBox.x - trackBox.x;
  }).toBeCloseTo(10, 1);
  await expect(icon).toHaveCSS('color', 'rgb(255, 255, 255)');
});

test('resizing at a fixed value relocates the decorative icon without changing the input', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon');
  const slider = page.getByRole('slider', { name: 'Media volume' });
  const icon = page.getByTestId('slider-track-icon');
  await slider.focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('10');
  await expect.poll(async () => {
    const iconBox = (await icon.boundingBox())!;
    const trackBox = (await page.locator('.slider__track').boundingBox())!;
    return iconBox.x - trackBox.x;
  }).toBeCloseTo(10, 1);

  await page.setViewportSize({ width: 360, height: 600 });
  await expect.poll(async () => {
    const iconBox = (await icon.boundingBox())!;
    const handleBox = (await page.locator('.slider__handle-nub').boundingBox())!;
    return iconBox.x - handleBox.x - handleBox.width;
  }).toBeCloseTo(16, 1);
  await expect(slider).toHaveValue('10');

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(async () => {
    const iconBox = (await icon.boundingBox())!;
    const trackBox = (await page.locator('.slider__track').boundingBox())!;
    return iconBox.x - trackBox.x;
  }).toBeCloseTo(10, 1);
});

test('the supported size family renders decorative icons and disabled icons cannot change values', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon-matrix');
  for (const [size, pixels] of [['medium', 24], ['large', 24], ['xLarge', 32]] as const) {
    const icon = page.getByTestId(`icon-${size}`);
    await expect(icon).toBeVisible();
    const box = (await icon.boundingBox())!;
    expect(box.width).toBe(pixels);
    expect(box.height).toBe(pixels);
  }
  for (const id of ['icon-xSmall', 'icon-small', 'icon-vertical']) {
    await expect(page.getByTestId(id)).toHaveCount(0);
  }
  await expect(page.getByRole('img')).toHaveCount(0);
  const disabled = page.getByRole('slider', { name: 'Disabled icon slider' });
  await expect(disabled).toBeDisabled();
  await disabled.scrollIntoViewIfNeeded();
  const iconBox = (await page.getByTestId('icon-disabled').boundingBox())!;
  await page.mouse.click(iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2);
  await expect(disabled).toHaveValue('60');
  await expect(page.getByTestId('icon-disabled')).toHaveCSS('color', 'rgb(255, 255, 255)');
});

test('logical icon placement and keyboard direction follow the RTL locale', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon-rtl');
  const slider = page.getByRole('slider', { name: 'RTL icon slider' });
  const icon = page.getByTestId('icon-rtl');
  const track = page.locator('.slider__track');
  await expect.poll(async () => {
    const a = (await track.boundingBox())!, b = (await icon.boundingBox())!;
    return a.x + a.width - b.x - b.width;
  }).toBeCloseTo(10, 1);
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveValue('61');
  await page.keyboard.press('Home');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveValue('3');
  await expect.poll(async () => {
    const a = (await page.locator('.slider__handle-nub').boundingBox())!;
    const b = (await icon.boundingBox())!;
    return a.x - b.x - b.width;
  }).toBeCloseTo(16, 1);
});

test('clicking decorative icon paint reaches the RAC track interaction', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon');
  const icon = (await page.getByTestId('slider-track-icon').boundingBox())!;
  await page.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2);
  const slider = page.getByRole('slider', { name: 'Media volume' });
  await expect(slider).toBeFocused();
  expect(Number(await slider.inputValue())).toBeLessThan(10);
  expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(0);
});

test('the icon inherits dynamic dark theme roles and remains visible in forced colors', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon-themes');
  const slider = page.getByRole('slider', { name: 'Dark themed icon slider' });
  const icon = page.getByTestId('icon-themed');
  const resolveRole = (role: string) => icon.evaluate((element, name) => {
    const probe = document.createElement('span');
    probe.style.color = `var(--${name})`;
    element.parentElement!.append(probe);
    const result = getComputedStyle(probe).color;
    probe.remove();
    return result;
  }, role);
  await expect(icon).toHaveCSS('color', await resolveRole('on-primary'));
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(icon).toHaveCSS('color', await resolveRole('on-surface-variant'));
  await page.emulateMedia({ forcedColors: 'active' });
  const expectDistinctTrackPaint = async (id: string) => {
    const glyph = page.getByTestId(id);
    await expect(glyph).toBeVisible();
    const colors = await glyph.evaluate((element) => {
      const wrapper = element.closest('.slider__track-icon')!;
      const segment = wrapper.closest('.slider')!.querySelector(
        wrapper.hasAttribute('data-over-active') ? '.slider__segment--active' : '.slider__segment--inactive',
      )!;
      return {
        icon: getComputedStyle(element).color,
        track: getComputedStyle(segment, '::before').backgroundColor,
      };
    });
    expect(colors.icon).not.toBe('rgba(0, 0, 0, 0)');
    expect(colors.icon).not.toBe(colors.track);
  };
  await expectDistinctTrackPaint('icon-themed');
  await page.keyboard.press('End');
  await expect(icon.locator('..')).toHaveAttribute('data-over-active', 'true');
  await expectDistinctTrackPaint('icon-themed');
  await openStory(page, 'components-slider--track-icon-matrix');
  await expectDistinctTrackPaint('icon-disabled');
});

test('track icon size, short-track relocation, disabled and RTL paint remain visually reviewable', async ({ page }) => {
  await openStory(page, 'components-slider--track-icon-examples');
  await expect(page.getByTestId('track-icon-examples')).toHaveScreenshot('slider-track-icons.png');
});
