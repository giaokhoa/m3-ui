import { expect, test, type Page } from '@playwright/test';

function day(page: Page, value: number) {
  return page.locator('.date-picker__cell:not([data-outside-month])').filter({ hasText: new RegExp(`^${value}$`) });
}

test('controlled DatePicker emits user selections without mount, rollback, or external-update callbacks', async ({ page }) => {
  await page.goto('/iframe.html?id=components-datepicker--controlled-state-contract&viewMode=story');
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date picker calendar, August 2026');
  await expect(page.getByTestId('selection-changes')).toHaveText('[]');
  await expect(page.getByTestId('month-changes')).toHaveText('[]');

  await day(page, 27).click();
  await expect(page.getByTestId('selection-changes')).toHaveText('["2026-08-27"]');
  await expect(day(page, 26)).toHaveAttribute('data-selected', 'true');

  await page.getByRole('button', { name: 'Load September' }).click();
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date picker calendar, September 2026');
  await expect(day(page, 6)).toHaveAttribute('data-selected', 'true');
  await expect(page.getByTestId('selection-changes')).toHaveText('["2026-08-27"]');
  await expect(page.getByTestId('month-changes')).toHaveText('[]');

  await day(page, 6).focus();
  await page.keyboard.press('ArrowRight');
  await expect(day(page, 7)).toBeFocused();
  await expect(page.getByTestId('month-changes')).toHaveText('[]');
  await page.keyboard.press('PageDown');
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date picker calendar, October 2026');
  await expect(day(page, 7)).toBeFocused();
  await expect(page.getByTestId('month-changes')).toHaveText('["2026-10-01"]');
});


test('declined controlled month navigation retains the current day focus', async ({ page }) => {
  await page.goto('/iframe.html?id=components-datepicker--controlled-state-contract&viewMode=story');
  await page.getByRole('checkbox', { name: 'Accept month navigation' }).uncheck();
  await day(page, 31).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date picker calendar, August 2026');
  await expect(day(page, 31)).toBeFocused();
  await expect(page.getByTestId('month-changes')).toHaveText('["2026-09-01"]');
  await expect(page.getByTestId('selection-changes')).toHaveText('[]');
});


test('untouched focused TimeInput text reconciles an external value on blur without emitting edits', async ({ page }) => {
  await page.goto('/iframe.html?id=components-timepicker--external-updates&viewMode=story');
  const hour = page.getByRole('textbox', { name: 'Hour' });
  const minute = page.getByRole('textbox', { name: 'Minute' });
  await expect(hour).toHaveValue('09');
  await hour.focus();
  await page.getByRole('button', { name: 'Apply external time', exact: true }).click();
  await expect(hour).toBeFocused();
  await expect(page.getByTestId('time-value')).toHaveText('{"hour":10,"minute":45}');
  await page.getByRole('button', { name: 'Leave input' }).click();
  await expect(hour).toHaveValue('10');
  await expect(minute).toHaveValue('45');
  await expect(page.getByTestId('time-changes')).toHaveText('[]');
  await expect(page.getByTestId('draft-changes')).toHaveText('[]');
});


test('invalid edited TimeInput drafts survive external values both during editing and after blur', async ({ page }) => {
  await page.goto('/iframe.html?id=components-timepicker--external-updates&viewMode=story');
  const minute = page.getByRole('textbox', { name: 'Minute' });
  await minute.fill('99');
  await expect(minute).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Apply external time', exact: true }).click();
  await expect(minute).toBeFocused();
  await page.getByRole('button', { name: 'Leave input' }).click();
  await expect(minute).toHaveValue('99');
  await page.getByRole('button', { name: 'Apply another time' }).click();
  await expect(page.getByTestId('time-value')).toHaveText('{"hour":11,"minute":30}');
  await expect(page.getByRole('textbox', { name: 'Hour' })).toHaveValue('11');
  await expect(minute).toHaveValue('99');
  await expect(minute).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('time-changes')).toHaveText('[]');
  await expect(page.getByTestId('draft-changes')).toHaveText('[{"hour":"09","minute":"99"}]');
});


test('controlled DateRangePicker emits one proposed range and no mount, rollback, or external-update callbacks', async ({ page }) => {
  await page.goto('/iframe.html?id=components-datepicker--controlled-range-state-contract&viewMode=story');
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date range picker calendar, August 2026');
  await expect(page.getByTestId('selection-changes')).toHaveText('[]');
  await expect(page.getByTestId('month-changes')).toHaveText('[]');
  await day(page, 27).click();
  await day(page, 29).click();
  await expect(page.getByTestId('selection-changes')).toHaveText('[{"start":"2026-08-27","end":"2026-08-29"}]');
  await expect(day(page, 20)).toHaveAttribute('data-selection-start', 'true');
  await expect(day(page, 25)).toHaveAttribute('data-selection-end', 'true');

  await page.getByRole('button', { name: 'Load September' }).click();
  await expect(page.getByRole('grid')).toHaveAttribute('aria-label', 'Date range picker calendar, September 2026');
  await expect(day(page, 6)).toHaveAttribute('data-selection-start', 'true');
  await expect(day(page, 8)).toHaveAttribute('data-selection-end', 'true');
  await expect(page.getByTestId('selection-changes')).toHaveText('[{"start":"2026-08-27","end":"2026-08-29"}]');
  await expect(page.getByTestId('month-changes')).toHaveText('[]');
});
