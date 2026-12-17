const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

async function openOlderTab(page) {
  await page.goto('/#daily');
  await page.getByRole('button', { name: 'Next clue' }).click();
  await page.getByRole('combobox').fill('ankle');
  // Only this document names a retired file. Reloading gets the current build.
  await page.evaluate(() => { Rounds.questionFile = 'clinic-questions.000000000000.json'; });
  await page.goto('/#questions');
}

test('a missing question file offers a page reload and keeps the daily draft and clue', async ({ page }) => {
  await openOlderTab(page);
  const reload = page.getByRole('button', { name: 'Reload page' });
  await expect(reload).toBeVisible();
  await expect(reload).toHaveAccessibleDescription(/latest questions/);
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  const result = await new AxeBuilder({ page }).include('#clinic-load').analyze();
  expect(result.violations).toEqual([]);
  await reload.press('Enter');
  await expect(page.locator('#clinic-prompt')).toBeVisible();
  await expect(page).toHaveURL(/#questions$/);
  await page.goto('/#daily');
  await expect(page.locator('#current-clue')).toHaveText('Clue 2 of 5');
  await expect(page.getByRole('combobox')).toHaveValue('ankle');
});

test('when storage fails, the new questions open separately from the unsaved draft', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'QuotaExceededError'); };
  });
  await openOlderTab(page);
  await expect(page.locator('#storage-warning')).toContainText('Keep this tab open');
  await expect(page.getByRole('button', { name: 'Reload page' })).toHaveCount(0);
  const popup = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Open in a new tab' }).click();
  const updated = await popup;
  await expect(updated.locator('#clinic-prompt')).toBeVisible();
  await updated.close();
  await page.goto('/#daily');
  await expect(page.getByRole('combobox')).toHaveValue('ankle');
});

test('a transient server error retries the question file without reloading the page', async ({ page }) => {
  let navigations = 0;
  page.on('request', request => { if (request.isNavigationRequest()) navigations++; });
  await page.route('**/clinic-questions.*.json', route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/#questions');
  await page.getByRole('button', { name: 'Try again' }).press('Enter');
  await expect(page.locator('#clinic-prompt')).toBeFocused();
  expect(navigations).toBe(1);
});
