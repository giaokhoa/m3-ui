import { expect, test, type Page } from '@playwright/test';

async function openStory(page: Page, name: string) {
  await page.goto(
    `/iframe.html?id=components-navigationsemantics--${name}&viewMode=story`,
  );
  await expect(page.getByRole('main')).toBeVisible();
}

for (const [story, direction] of [
  ['bar-panels', 'ArrowRight'],
  ['rail-panels', 'ArrowDown'],
  ['wide-rail-panels', 'ArrowDown'],
  ['drawer-panels', 'ArrowDown'],
] as const) {
  test(`${story}: one tab stop, disabled skipping, manual activation and panel relationships`, async ({
    page,
  }) => {
    await openStory(page, story);
    const tablist = page.getByRole('tablist', { name: 'Library sections' });
    const home = tablist.getByRole('tab', { name: 'Home' });
    const search = tablist.getByRole('tab', { name: 'Search' });
    const disabled = tablist.getByRole('tab', { name: 'Unavailable' });

    await expect(tablist).toHaveAttribute(
      'aria-orientation',
      story === 'bar-panels' ? 'horizontal' : 'vertical',
    );
    await expect(home).toHaveAttribute('tabindex', '0');
    await expect(search).toHaveAttribute('tabindex', '-1');
    await expect(disabled).toBeDisabled();
    await page.getByRole('button', { name: 'Before navigation' }).focus();
    await page.keyboard.press('Tab');
    await expect(home).toBeFocused();

    await page.keyboard.press(direction);
    await expect(search).toBeFocused();
    await expect(home).toHaveAttribute('aria-selected', 'true');
    await expect(search).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel', { name: 'Home' })).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(search).toHaveAttribute('aria-selected', 'true');
    await expect(home).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByLabel('Selection')).toHaveText('search');
    await expect(page.getByLabel('Press count')).toHaveText('1');
    const panel = page.getByRole('tabpanel', { name: 'Search' });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Action in Search' })).toBeVisible();
    await expect(search).toHaveAttribute(
      'aria-controls',
      (await panel.getAttribute('id')) as string,
    );
    await expect(panel).toHaveAttribute(
      'aria-labelledby',
      (await search.getAttribute('id')) as string,
    );
    await expect(page.getByRole('tabpanel', { name: 'Home' })).toHaveCount(0);

    await page.keyboard.press('End');
    await expect(tablist.getByRole('tab', { name: 'Saved' })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.getByLabel('Selection')).toHaveText('saved');
    await expect(page.getByLabel('Press count')).toHaveText('2');
    await page.keyboard.press('Home');
    await expect(home).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).not.toHaveAttribute('role', 'tab');
  });
}

test('custom button render composes generated semantics, focus, callbacks and style', async ({
  page,
}) => {
  await openStory(page, 'bar-panels');
  const home = page.getByRole('tab', { name: 'Home' });
  const search = page.getByRole('tab', { name: 'Search' });
  await expect(home).toHaveAttribute('data-custom-host', 'true');
  await home.focus();
  await expect(home).toHaveClass(/custom-focused/);
  await expect(home).toHaveCSS('outline-offset', '7px');
  await page.keyboard.press('ArrowRight');
  await expect(search).toBeFocused();
  await expect(page.getByLabel('Focus count')).toHaveText('2');
  await expect(search).toHaveAttribute('data-label-hidden', 'true');
  await page.keyboard.press('Space');
  await expect(search).not.toHaveAttribute('data-label-hidden');
  await expect(home).toHaveAttribute('data-label-hidden', 'true');
  await expect(page.getByLabel('Press count')).toHaveText('1');
});

test('automatic activation changes panels on focus without synthesizing an item press', async ({
  page,
}) => {
  await openStory(page, 'automatic-panels');
  await page.getByRole('tab', { name: 'Home' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Search' })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Search' })).toBeVisible();
  await expect(page.getByLabel('Selection')).toHaveText('search');
  await expect(page.getByLabel('Press count')).toHaveText('0');
});

test.describe('RTL application locale', () => {
  test.use({ locale: 'ar' });

  test('horizontal arrows follow reading direction and skip disabled items', async ({
    page,
  }) => {
    await openStory(page, 'rtl-panels');
    const home = page.getByRole('tab', { name: 'Home' });
    const search = page.getByRole('tab', { name: 'Search' });
    await home.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(search).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('tabpanel', { name: 'Search' })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(home).toBeFocused();
  });
});

test('all route families expose native links, current page and no tab collection', async ({
  page,
}) => {
  await openStory(page, 'route-links');
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(page.getByRole('tab')).toHaveCount(0);
  const currentLinks = page.getByRole('link', { name: 'Home', exact: true });
  await expect(currentLinks).toHaveCount(4);
  for (const link of await currentLinks.all()) {
    await expect(link).toHaveAttribute('href', '#home');
    await expect(link).toHaveAttribute('aria-current', 'page');
  }
  const bar = page.getByRole('navigation', { name: 'Bar routes' });
  const search = bar.getByRole('link', { name: 'Search' });
  await expect(search).toHaveAttribute('data-router-link', 'true');
  await expect(search).toHaveAttribute('href', '#search');
  await bar.getByRole('link', { name: 'Home' }).focus();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#search$/);
  const disabled = bar.getByRole('link', { name: 'Unavailable' });
  await expect(disabled).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Tab');
  await expect(
    page
      .getByRole('navigation', { name: 'Rail routes', exact: true })
      .getByRole('link', { name: 'Home' }),
  ).toBeFocused();
  await disabled.click({ force: true });
  await expect(page).toHaveURL(/#search$/);
});

test('an item without a tab collection remains an operable button', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=components-navigationsemantics--standalone-action&viewMode=story',
  );
  const action = page.getByRole('button', { name: 'Toggle section' });
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(action).toHaveAttribute('aria-pressed', 'false');
  await action.click();
  await expect(action).toHaveAttribute('aria-pressed', 'true');
});

test('custom item wrappers and fragments support numeric keys and uncontrolled selection', async ({
  page,
}) => {
  await openStory(page, 'uncontrolled-wrapped-items');
  const first = page.getByRole('tab', { name: 'First' });
  const second = page.getByRole('tab', { name: 'Second' });
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Second' })).toHaveText(
    'Second content',
  );
  await second.focus();
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'First' })).toHaveText(
    'First content',
  );
});

test('modal wide rail preserves uncontrolled selection across its two hosts', async ({
  page,
}) => {
  await openStory(page, 'modal-selection');
  await page.getByRole('tab', { name: 'Home' }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tab', { name: 'Search' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  const dialog = page.getByRole('dialog', { name: 'Modal destinations' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Search' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Search' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('modal wide rail forwards link semantics into its overlay', async ({
  page,
}) => {
  await openStory(page, 'modal-route-links');
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  const dialog = page.getByRole('dialog', { name: 'Modal destinations' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Home' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(dialog.getByRole('tablist')).toHaveCount(0);
  await dialog.getByRole('link', { name: 'Search' }).click();
  await expect(page).toHaveURL(/#search$/);
});
