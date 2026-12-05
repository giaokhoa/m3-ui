import { expect, test } from '@playwright/test';
import { installBrowserRuntimeGuard } from '../test-support/runtimeGuard';

test.use({ viewport: { width: 480, height: 800 } });

test('uncontrolled open and back update compact panes; resizing and hidden panes retain local input', async ({
  page,
}) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=list-detail');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(page.getByTestId('selection-requests')).toHaveText('[]');
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeHidden();
  await page.getByRole('textbox', { name: 'List filter' }).fill('Unread');
  await page.getByRole('button', { name: 'Open alpha', exact: true }).click();
  await expect(page.getByTestId('selected-key')).toHaveText('alpha');
  await expect(page.getByTestId('can-go-back')).toHaveText('true');
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Message list' })).toBeHidden();
  await page
    .getByRole('textbox', { name: 'Draft reply' })
    .fill('Reply kept across layouts');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'List filter' })).toHaveValue(
    'Unread',
  );
  await expect(page.getByRole('textbox', { name: 'Draft reply' })).toHaveValue(
    'Reply kept across layouts',
  );
  await expect(page.getByTestId('selection-requests')).toHaveText('["alpha"]');
  await page.setViewportSize({ width: 480, height: 800 });
  await page.getByRole('button', { name: 'Back to list', exact: true }).click();
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await expect(page.getByTestId('can-go-back')).toHaveText('false');
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'List filter' })).toHaveValue(
    'Unread',
  );
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null]',
  );
  await page.getByRole('button', { name: 'Back to list', exact: true }).click();
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null]',
  );
  runtime.assertClean();
});

test('controlled selection stays parent-owned when requests are rejected, and external updates emit no requests', async ({
  page,
}) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=list-detail-controlled');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(page.getByTestId('selection-requests')).toHaveText('[]');
  await page.getByRole('button', { name: 'Open alpha', exact: true }).click();
  await expect(page.getByTestId('selection-requests')).toHaveText('["alpha"]');
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'External beta', exact: true })
    .click();
  await expect(page.getByTestId('selected-key')).toHaveText('beta');
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  await expect(page.getByTestId('selection-requests')).toHaveText('["alpha"]');
  await page.getByRole('button', { name: 'Back to list', exact: true }).click();
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null]',
  );
  await expect(page.getByTestId('selected-key')).toHaveText('beta');
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Accept requests', exact: true })
    .click();
  await page.getByRole('button', { name: 'Back to list', exact: true }).click();
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await page.getByRole('button', { name: 'Open alpha', exact: true }).click();
  await expect(page.getByTestId('selected-key')).toHaveText('alpha');
  await page
    .getByRole('button', { name: 'External list', exact: true })
    .click();
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null,null,"alpha"]',
  );
  runtime.assertClean();
});

test('initial selection hydrates without replacing detail DOM, and unmount/remount owns cleanup', async ({
  page,
}) => {
  const runtime = installBrowserRuntimeGuard(page);
  let releaseClient!: () => void;
  const ready = new Promise<void>((resolve) => {
    releaseClient = resolve;
  });
  await page.route('**/client.tsx', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/?scenario=list-detail-initial', { waitUntil: 'commit' });
  const input = page.getByRole('textbox', { name: 'Draft reply' });
  await expect(input).toBeVisible();
  await input.fill('Before hydration');
  releaseClient();
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await expect(input).toHaveValue('Before hydration');
  await expect(page.getByTestId('selected-key')).toHaveText('alpha');
  await expect(page.getByTestId('selection-requests')).toHaveText('[]');
  await page.getByRole('button', { name: 'Unmount list detail' }).click();
  await expect(page.getByTestId('selected-key')).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: 'Mount list detail' }).click();
  await expect(page.getByTestId('selected-key')).toHaveText('alpha');
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  await expect(page.getByTestId('selection-requests')).toHaveText('[]');
  runtime.assertClean();
});

test('uncontrolled actions compose in one event and emit one request per selection change', async ({
  page,
}) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=list-detail');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await page
    .getByRole('button', { name: 'Open alpha then back', exact: true })
    .click();
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null]',
  );
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Open alpha twice', exact: true })
    .click();
  await expect(page.getByTestId('selected-key')).toHaveText('alpha');
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null,"alpha"]',
  );
  await expect(
    page.getByRole('region', { name: 'Message detail' }),
  ).toBeVisible();
  runtime.assertClean();
});

test('back cancels an uncommitted uncontrolled selection after a concurrent render suspends', async ({
  page,
}) => {
  const runtime = installBrowserRuntimeGuard(page);
  await page.goto('/?scenario=list-detail');
  await expect(page.getByTestId('hydration-status')).toHaveText('hydrated');
  await page
    .getByRole('button', { name: 'Open suspended alpha', exact: true })
    .click();
  await expect(page.getByTestId('selection-pending')).toHaveText('pending');
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await page.getByRole('button', { name: 'Back to list', exact: true }).click();
  await expect(page.getByTestId('selection-pending')).toHaveText('ready');
  await expect(page.getByTestId('selected-key')).toHaveText('list');
  await expect(page.getByTestId('selection-requests')).toHaveText(
    '["alpha",null]',
  );
  await expect(
    page.getByRole('region', { name: 'Message list' }),
  ).toBeVisible();
  runtime.assertClean();
});
