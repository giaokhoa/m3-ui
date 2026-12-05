import { expect, test, type Locator, type Page } from '@playwright/test';

async function openStory(page: Page, id = 'components-switch--dragging') {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`, { waitUntil: 'networkidle' });
  await expect(page.locator('#storybook-root')).toBeVisible();
}

function switchRoot(page: Page, name: string) {
  return page.locator('.switch').filter({ has: page.getByRole('switch', { name, exact: true }) });
}

async function thumbCenter(root: Locator) {
  return root.evaluate((element) => {
    const track = element.querySelector<HTMLElement>('.switch__track')!;
    const trackBox = track.getBoundingClientRect();
    const thumb = element.querySelector('.switch__thumb-shell')!.getBoundingClientRect();
    const center = (thumb.left + thumb.right) / 2;
    return getComputedStyle(track).direction === 'rtl' ? trackBox.right - center : center - trackBox.left;
  });
}

async function beginDrag(page: Page, root: Locator, delta: number) {
  const box = (await root.locator('.switch__thumb-shell').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + delta, y, { steps: 3 });
}

test.describe('Switch dragging', () => {
  test('commits once, keeps the next click, and preserves keyboard activation', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    const control = page.getByRole('switch', { name: 'Controlled', exact: true });
    const changes = page.getByRole('status', { name: 'Controlled changes' });

    await beginDrag(page, root, 12);
    await page.mouse.up();
    await expect(control).toBeChecked();
    await expect(changes).toHaveText('1');
    // This click can arrive while the first selection is still settling.
    await root.locator('.switch__track').click({ position: { x: 16, y: 16 } });
    await expect(control).not.toBeChecked();
    await expect(changes).toHaveText('2');
    await control.focus();
    await page.keyboard.press('Space');
    await expect(control).toBeChecked();
    await expect(changes).toHaveText('3');
  });

  test('settles a short drag at its original anchor without firing change', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    await beginDrag(page, root, 5);
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(21, 0);
    await page.mouse.up();
    await expect(page.getByRole('switch', { name: 'Controlled', exact: true })).not.toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('0');
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
  });

  test('rolls back a rejected controlled update without a parent rerender', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Rejected update');
    await beginDrag(page, root, 20);
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(36, 0);
    await page.mouse.up();
    await expect(page.getByRole('switch', { name: 'Rejected update' })).not.toBeChecked();
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await expect(root).not.toHaveAttribute('data-pressed');
    await expect(root.locator('.switch__thumb-shell')).toHaveCSS('width', '16px');
  });

  test('keeps native uncontrolled form values, focus, and reset after dragging', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Native form');
    const control = page.getByRole('switch', { name: 'Native form' });
    const form = page.getByRole('form', { name: 'Switch form' });
    const values = () => form.evaluate((element) => Object.fromEntries(new FormData(element as HTMLFormElement)));

    await beginDrag(page, root, 12);
    await page.mouse.up();
    await expect(control).toBeChecked();
    await expect(control).toBeFocused();
    await expect(page.getByRole('status', { name: 'Native changes' })).toHaveText('1');
    expect(await values()).toEqual({ notifications: 'enabled' });
    await page.getByRole('button', { name: 'Reset form' }).click();
    await expect(control).not.toBeChecked();
    expect(await values()).toEqual({});
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
  });

  test('captures a drag outside the track, clamps it, and can drag back', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    const control = page.getByRole('switch', { name: 'Controlled', exact: true });
    await beginDrag(page, root, 180);
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(36, 0);
    await page.mouse.up();
    await expect(control).toBeChecked();
    await expect(root).not.toHaveAttribute('data-pressed');
    await beginDrag(page, root, -180);
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await page.mouse.up();
    await expect(control).not.toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('2');
  });

  test('cancels pointer movement without committing or consuming the next click', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    const control = page.getByRole('switch', { name: 'Controlled', exact: true });
    await beginDrag(page, root, 20);
    await root.locator('.switch__control-slot').dispatchEvent('pointercancel', {
      pointerId: 1, pointerType: 'mouse', isPrimary: true,
    });
    await page.mouse.up();
    await expect(control).not.toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('0');
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await expect(root).not.toHaveAttribute('data-pressed');
    await root.click();
    await expect(control).toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('1');
  });

  for (const mode of ['disabled', 'read-only']) {
    test(`cancels when made ${mode} during a gesture and resumes after re-enabling`, async ({ page }) => {
      await openStory(page);
      const root = switchRoot(page, 'Availability');
      const control = page.getByRole('switch', { name: 'Availability' });
      await beginDrag(page, root, 20);
      // An application update while the pointer is still held.
      await page.getByRole('button', { name: `Toggle ${mode}` }).evaluate((element) => (element as HTMLButtonElement).click());
      await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
      await page.mouse.up();
      await expect(control).not.toBeChecked();
      await beginDrag(page, root, 20);
      await page.mouse.up();
      await expect(control).not.toBeChecked();
      await page.getByRole('button', { name: `Toggle ${mode}` }).click();
      await root.click();
      await expect(control).toBeChecked();
    });
  }

  test('reverses a controlled selection before its animation settles', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    const observed = await page.evaluate(async () => {
      const buttons = [...document.querySelectorAll('button')];
      buttons.find((button) => button.textContent === 'Select externally')!.click();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const track = document.querySelector('.switch__track')!.getBoundingClientRect();
      const thumbElement = document.querySelector('.switch__thumb-shell')!;
      const animations = thumbElement.getAnimations();
      const running = animations.some((animation) => animation.playState === 'running');
      // Inspect a deterministic intermediate browser frame even on a busy CI worker.
      for (const animation of animations) animation.currentTime = 40;
      const thumb = thumbElement.getBoundingClientRect();
      const center = (thumb.left + thumb.right) / 2 - track.left;
      buttons.find((button) => button.textContent === 'Clear externally')!.click();
      return { center, running };
    });
    expect(observed.running).toBe(true);
    expect(observed.center).toBeGreaterThan(16);
    expect(observed.center).toBeLessThan(36);
    await expect(page.getByRole('switch', { name: 'Controlled', exact: true })).not.toBeChecked();
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('0');
  });

  test('mirrors drag direction and keeps the state layer centered in an RTL provider', async ({ page }) => {
    await openStory(page, 'components-switch--motion-and-direction');
    const root = switchRoot(page, 'RTL switch');
    await beginDrag(page, root, -12);
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(28, 0);
    const centers = await root.evaluate((element) => {
      const thumb = element.querySelector('.switch__thumb-shell')!.getBoundingClientRect();
      const layer = element.querySelector('.switch__state-layer')!.getBoundingClientRect();
      return { thumb: (thumb.left + thumb.right) / 2, layer: (layer.left + layer.right) / 2 };
    });
    expect(centers.layer).toBeCloseTo(centers.thumb, 1);
    await page.mouse.up();
    await expect(page.getByRole('switch', { name: 'RTL switch' })).toBeChecked();
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(36, 0);
  });

  test('honors live auto, reduced, and full motion without losing final drag geometry', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-switch--motion-and-direction');
    const auto = switchRoot(page, 'Auto motion');
    const reduced = switchRoot(page, 'Reduced motion');
    const full = switchRoot(page, 'Full motion');
    await expect(auto.locator('.switch__thumb-shell')).toHaveCSS('transition-duration', '0s');
    await expect(reduced.locator('.switch__thumb-shell')).toHaveCSS('transition-duration', '0s');
    await expect(full.locator('.switch__thumb-shell')).toHaveCSS('transition-duration', '0.137s, 0.137s, 0.137s');
    await beginDrag(page, reduced, 12);
    await expect(reduced.locator('.switch__thumb-shell')).toHaveCSS('width', '28px');
    await expect.poll(() => thumbCenter(reduced)).toBeCloseTo(28, 0);
    await page.mouse.up();
    await expect(page.getByRole('switch', { name: 'Reduced motion' })).toBeChecked();
    expect(await thumbCenter(reduced)).toBeCloseTo(36, 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(auto.locator('.switch__thumb-shell')).toHaveCSS('transition-duration', '0.137s, 0.137s, 0.137s');
    await expect(reduced.locator('.switch__thumb-shell')).toHaveCSS('transition-duration', '0s');
  });
  test('supports a real touch drag and rolls back a canceled touch gesture', async ({ page }) => {
    await openStory(page);
    const root = switchRoot(page, 'Controlled');
    const control = page.getByRole('switch', { name: 'Controlled', exact: true });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const box = (await root.locator('.switch__track').boundingBox())!;
    const touch = (x: number) => [{ x: box.x + x, y: box.y + 16, id: 1 }];
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(16) });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(28) });
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(28, 0);
    await expect(control).not.toBeChecked();
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(control).not.toBeChecked();
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('0');

    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(16) });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(28) });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(control).toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('1');
    await expect(root).not.toHaveAttribute('data-pressed');
    await session.detach();
  });

  test('allows vertical touch scrolling without selecting the switch', async ({ page }) => {
    await openStory(page);
    await page.evaluate(() => { document.body.style.minHeight = '2000px'; });
    const root = switchRoot(page, 'Controlled');
    const box = (await root.locator('.switch__track').boundingBox())!;
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (deltaY: number) => [{ x: box.x + 16, y: box.y + 16 + deltaY, id: 1 }];
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(0) });
    for (const delta of [-10, -30, -60, -100]) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(delta) });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole('switch', { name: 'Controlled', exact: true })).not.toBeChecked();
    await expect(page.getByRole('status', { name: 'Controlled changes' })).toHaveText('0');
    await expect(root).not.toHaveAttribute('data-pressed');
    await expect.poll(() => thumbCenter(root)).toBeCloseTo(16, 0);
    await session.detach();
  });

});
