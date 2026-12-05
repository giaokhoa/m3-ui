import { expect, test, type Locator, type Page } from '@playwright/test';

async function openStory(page: Page, id: string) {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`, {
    waitUntil: 'networkidle',
  });
  await expect(page.locator('#storybook-root')).toBeVisible();
}

function expectClose(actual: number | undefined, expected: number) {
  expect(actual).not.toBeUndefined();
  expect(Math.abs((actual ?? 0) - expected)).toBeLessThan(0.8);
}

async function elevationPaint(surface: Locator) {
  if (await surface.getAttribute('data-elevation')) return surface;
  return surface.locator('[data-elevation]').first();
}

async function dragHandleBy(page: Page, handle: Locator, deltaY: number) {
  const box = await handle.boundingBox();
  if (!box) throw new Error('BottomSheet drag handle missing');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + deltaY * 0.9, { steps: 6 });
  await page.waitForTimeout(180);
  await page.mouse.move(x, y + deltaY);
  await page.mouse.up();
}

async function openModalSheet(page: Page) {
  const trigger = page.getByTestId('modal-bottom-sheet-trigger');
  await trigger.click();
  const sheet = page.getByTestId('modal-bottom-sheet');
  await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
  return { trigger, sheet };
}

test.describe('Material 3 BottomSheet browser contract', () => {
  test('uses the 640px surface, top-only 28px shape, elevation and canonical 32x4 handle', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--default');
    const stage = page.getByTestId('bottom-sheet-stage');
    const sheet = page.getByTestId('bottom-sheet-default');
    const elevation = await elevationPaint(sheet);
    const handle = sheet.locator('.bottom-sheet__drag-handle');
    const bar = sheet.locator('.bottom-sheet__drag-handle-bar');
    const stageBox = await stage.boundingBox();
    const sheetBox = await sheet.boundingBox();
    const handleBox = await handle.boundingBox();
    const barBox = await bar.boundingBox();
    const surface = await sheet.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        backgroundColor: computed.backgroundColor,
        color: computed.color,
        borderStartStartRadius: computed.borderStartStartRadius,
        borderStartEndRadius: computed.borderStartEndRadius,
        borderEndStartRadius: computed.borderEndStartRadius,
        borderEndEndRadius: computed.borderEndEndRadius,
        maxWidth: computed.maxWidth,
      };
    });

    await expect(elevation).toHaveAttribute('data-elevation', 'level1');
    expectClose(sheetBox?.width, 640);
    expect(surface.maxWidth).toBe('640px');
    expect(surface.backgroundColor).toBe('rgb(247, 242, 250)');
    expect(surface.color).toBe('rgb(29, 27, 32)');
    expect(surface.borderStartStartRadius).toBe('28px');
    expect(surface.borderStartEndRadius).toBe('28px');
    expect(surface.borderEndStartRadius).toBe('0px');
    expect(surface.borderEndEndRadius).toBe('0px');
    expect(await elevation.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe('none');
    expectClose(handleBox?.height, 48);
    expectClose(barBox?.width, 32);
    expectClose(barBox?.height, 4);
    expectClose(
      sheetBox?.y,
      (stageBox?.y ?? 0) + (stageBox?.height ?? 0) - (sheetBox?.height ?? 0) / 2,
    );
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
  });

  test('a short sheet exposes half its content while remaining PartiallyExpanded', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--short-content');
    const stage = page.getByTestId('bottom-sheet-stage');
    const sheet = page.getByTestId('bottom-sheet-short');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    const stageBox = await stage.boundingBox();
    const sheetBox = await sheet.boundingBox();

    expectClose(
      (sheetBox?.y ?? 0) + (sheetBox?.height ?? 0) / 2,
      (stageBox?.y ?? 0) + (stageBox?.height ?? 0),
    );
    expect((sheetBox?.height ?? 0) < (stageBox?.height ?? 0) / 2).toBe(true);
  });

  test('the native handle action expands and collapses through SheetState', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--default');
    const sheet = page.getByTestId('bottom-sheet-default');

    const expand = page.getByRole('button', { name: 'Expand bottom sheet' });
    await expand.click();
    await expect(sheet).toHaveAttribute('data-state', 'expanded');

    const collapse = page.getByRole('button', { name: 'Collapse bottom sheet' });
    await collapse.click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
  });

  test('real pointer drag settles across the AndroidX positional threshold', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--default');
    const sheet = page.getByTestId('bottom-sheet-default');
    let handle = page.getByRole('button', { name: 'Expand bottom sheet' });

    await dragHandleBy(page, handle, -80);
    await expect(sheet).toHaveAttribute('data-state', 'expanded');

    handle = page.getByRole('button', { name: 'Collapse bottom sheet' });
    await dragHandleBy(page, handle, 80);
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
  });

  test('imperative state controls remain non-modal and Hidden becomes inert', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--state-controls');
    const sheet = page.getByTestId('bottom-sheet-controls');

    await page.getByRole('button', { name: 'Hide sheet' }).click();
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await expect(sheet).toHaveAttribute('aria-hidden', 'true');
    expect(await sheet.getAttribute('inert')).not.toBeNull();

    await page.getByRole('button', { name: 'Show sheet' }).click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect(sheet).not.toHaveAttribute('aria-hidden', 'true');
    expect(await sheet.getAttribute('inert')).toBeNull();
  });

  test('uses DefaultSpatial settling and FastEffects hiding motion', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--state-controls');
    const sheet = page.getByTestId('bottom-sheet-controls');

    const settle = await sheet.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        duration: computed.transitionDuration,
        timing: computed.transitionTimingFunction,
      };
    });
    expect(settle.duration).toBe('0.194s');
    expect(settle.timing).toContain('linear(');

    await page.getByRole('button', { name: 'Hide sheet' }).click();
    const hide = await sheet.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        duration: computed.transitionDuration,
        timing: computed.transitionTimingFunction,
      };
    });
    expect(hide.duration).toBe('0.108s');
    expect(hide.timing).toContain('linear(');
  });

  test('modal sheet uses dialog semantics, canonical scrim motion and modal elevation', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--modal');
    const { sheet } = await openModalSheet(page);
    const elevation = await elevationPaint(sheet);
    const dialog = page.getByRole('dialog', { name: 'Modal places' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Tab');
    const handle = page.getByRole('button', { name: 'Expand bottom sheet' });
    await expect(handle).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect
      .poll(() =>
        dialog.evaluate((element) => element.contains(document.activeElement)),
      )
      .toBe(true);
    await expect(elevation).toHaveAttribute('data-elevation', 'level1');

    const overlay = page.locator('.modal-bottom-sheet-overlay');
    await page.waitForTimeout(200);
    const visual = await overlay.evaluate((element) => {
      const scrim = getComputedStyle(element, '::before');
      return {
        scrimOpacity: scrim.opacity,
        scrimDuration: scrim.transitionDuration,
        scrimTiming: scrim.transitionTimingFunction,
        activeInsideDialog: document.activeElement?.closest('[role="dialog"]') !== null,
      };
    });

    expect(visual.scrimOpacity).toBe('0.32');
    expect(visual.scrimDuration).toBe('0.166s');
    expect(visual.scrimTiming).toContain('linear(');
    expect(await elevation.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe('none');
    expect(visual.activeInsideDialog).toBe(true);
  });

  test('outside dismiss hides first, then calls back and restores trigger focus', async ({
    page,
  }) => {
    await openStory(page, 'components-bottomsheet--modal');
    const { trigger, sheet } = await openModalSheet(page);
    const count = page.getByTestId('modal-bottom-sheet-dismiss-count');
    const overlay = page.locator('.modal-bottom-sheet-overlay');

    await overlay.click({ position: { x: 12, y: 12 } });
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await expect(count).toHaveText('0');
    await expect(count).toHaveText('1');
    await expect(sheet).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('Escape follows the same hide-before-dismiss lifecycle', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--modal');
    const { trigger, sheet } = await openModalSheet(page);
    const count = page.getByTestId('modal-bottom-sheet-dismiss-count');

    await page.keyboard.press('Escape');
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await expect(count).toHaveText('1');
    await expect(sheet).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('outside dismissal can be disabled without disabling Escape', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--modal-no-outside-dismiss');
    const { sheet } = await openModalSheet(page);
    const count = page.getByTestId('modal-bottom-sheet-dismiss-count');
    const overlay = page.locator('.modal-bottom-sheet-overlay');

    await overlay.click({ position: { x: 12, y: 12 } });
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect(count).toHaveText('0');

    await page.keyboard.press('Escape');
    await expect(count).toHaveText('1');
  });
});
