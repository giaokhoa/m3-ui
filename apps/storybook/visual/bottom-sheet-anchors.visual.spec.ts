import { expect, test, type Locator } from '@playwright/test';
import { openStory } from '../test-support/story';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

async function topInStage(sheet: Locator, stage: Locator) {
  const sheetBox = await sheet.boundingBox();
  const stageBox = await stage.boundingBox();
  if (!sheetBox || !stageBox) throw new Error('Measured sheet or stage is missing');
  return sheetBox.y - stageBox.y;
}

test.describe('Current Material BottomSheet anchors', () => {
  test.use({ viewport: { width: 1024, height: 1100 }, reducedMotion: 'reduce' });
  let runtimeGuard: ReturnType<typeof installBrowserRuntimeGuard>;
  test.beforeEach(({ page }) => { runtimeGuard = installBrowserRuntimeGuard(page); });
  test.afterEach(() => { runtimeGuard.assertClean(); });

  test('a short sheet keeps its partial state through handle expansion and collapse', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--anchor-sizing');
    const sheet = page.getByTestId('bottom-sheet-anchor-contract');
    const stage = page.getByTestId('bottom-sheet-anchor-stage');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);

    await page.getByRole('button', { name: 'Expand bottom sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(600, 0);
    await page.getByRole('button', { name: 'Collapse bottom sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
  });

  test('content and container resizing retain the partial state at the new anchor', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--anchor-sizing');
    const sheet = page.getByTestId('bottom-sheet-anchor-contract');
    const stage = page.getByTestId('bottom-sheet-anchor-stage');
    await page.getByRole('button', { name: 'Set tall content', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(500, 0);
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await page.getByRole('button', { name: 'Set compact viewport', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(200, 0);
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await page.getByRole('button', { name: 'Set full viewport', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(500, 0);
    await page.getByRole('button', { name: 'Set short content', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
  });

  test('explicit peek heights retain their pixel geometry and selected state', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--anchor-sizing');
    const sheet = page.getByTestId('bottom-sheet-anchor-contract');
    const stage = page.getByTestId('bottom-sheet-anchor-stage');
    await page.getByRole('button', { name: 'Use 56px peek', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(744, 0);
    await page.getByRole('button', { name: 'Use full peek', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(600, 0);
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await page.getByRole('button', { name: 'Use default partial', exact: true }).click();
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
  });

  test('a supplied controller can exclude the partial state', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--anchor-sizing');
    const sheet = page.getByTestId('bottom-sheet-anchor-contract');
    const stage = page.getByTestId('bottom-sheet-anchor-stage');
    await page.getByRole('button', { name: 'Disable partial', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(600, 0);
    await page.getByRole('button', { name: 'Show sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'expanded');
    await page.getByRole('button', { name: 'Enable partial', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
  });

  test('empty content has no partial state and recovers through the public controller', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--anchor-sizing');
    const sheet = page.getByTestId('bottom-sheet-anchor-contract');
    const stage = page.getByTestId('bottom-sheet-anchor-stage');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);

    await page.getByRole('button', { name: 'Empty content', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await expect(sheet).toHaveAttribute('aria-hidden', 'true');
    expect(await sheet.getAttribute('inert')).not.toBeNull();

    await page.getByRole('button', { name: 'Show sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await page.getByRole('button', { name: 'Restore and show sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
    await page.getByRole('button', { name: 'Empty content', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await page.getByRole('button', { name: 'Set short content', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'hidden');
    await page.getByRole('button', { name: 'Show sheet', exact: true }).click();
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(() => topInStage(sheet, stage)).toBeCloseTo(700, 0);
  });
  test('one Escape dismisses a short partial modal and restores trigger focus', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--modal-short-content');
    const trigger = page.getByTestId('modal-bottom-sheet-trigger');
    await trigger.click();
    const sheet = page.getByTestId('modal-bottom-sheet');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect.poll(async () => (await sheet.boundingBox())?.y).toBeCloseTo(1000, 0);
    await expect(page.getByRole('dialog', { name: 'Modal places' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('modal-bottom-sheet-dismiss-count')).toHaveText('1');
    await expect(sheet).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('a supplied controller can veto dismissal of a short partial modal', async ({ page }) => {
    await openStory(page, 'components-bottomsheet--modal-short-content-veto-dismiss');
    await page.getByTestId('modal-bottom-sheet-trigger').click();
    const sheet = page.getByTestId('modal-bottom-sheet');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('modal-bottom-sheet-dismiss-count')).toHaveText('0');
    await expect(sheet).toHaveAttribute('data-state', 'partially-expanded');
    await expect(page.getByRole('dialog', { name: 'Modal places' })).toBeVisible();
  });

});
