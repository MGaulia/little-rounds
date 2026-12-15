const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

async function checkScreen(page, label) {
  await test.step(label, async () => {
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const issues = result.violations.map(rule => ({
      id: rule.id, help: rule.help, targets: rule.nodes.map(node => node.target)
    }));
    expect(issues, label).toEqual([]);
  });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
});

test('a correct guess and its score stay visible on solve and resume', async ({ page }) => {
  // Keep the same case even when an addition changes the daily rotation.
  await page.addInitScript(() => {
    const key = 'little-rounds-v1';
    if (!localStorage.getItem(key)) {
      const daily = { '2026-12-14': { id: 'lateral-ankle-sprain', actions: [] } };
      localStorage.setItem(key, JSON.stringify({ daily }));
    }
  });
  await page.goto('/#daily');
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await expect(page.getByRole('option').first()).toBeVisible();
  await field.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await field.fill('Lateral ankle sprain');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  for (const state of ['solved', 'resumed']) {
    if (state === 'resumed') await page.reload();
    await expect(page.locator('#clinic-prompt')).toBeVisible();
    await expect(page.locator('#result-heading')).toHaveText('Lateral ankle sprain');
    await expect(page.locator('.result-kicker')).toContainText('1 of 5');
    await checkScreen(page, state);
    await expect(page.locator('#result-heading')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.result-kicker')).toBeInViewport({ ratio: 1 });
  }
  await page.locator('.clinic-choice').first().click();
  await expect(page.locator('[data-action=share]')).toBeVisible();
  await checkScreen(page, 'completed');
});

test('navigation, search and Clinic recovery remain accessible', async ({ page }) => {
  await page.goto('/');
  await checkScreen(page, 'home');
  await page.locator('.st-launch').click();
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('combobox')).toBeFocused();
  await expect(page.locator('#form-error')).not.toBeEmpty();
  await checkScreen(page, 'invalid guess');

  await page.goto('/#practice');
  await page.locator('.practice-picker > summary').click();
  await page.locator('#practice-search').fill('zzzzzz');
  await checkScreen(page, 'no practice matches');

  await page.route('**/clinic-questions.*.json', route => route.abort(), { times: 1 });
  await page.goto('/#questions');
  const retry = page.locator('[data-action=reload-clinic]');
  await expect(retry).toBeVisible();
  await checkScreen(page, 'Clinic failed to load');
  await retry.press('Enter');
  await expect(page.locator('.clinic-choice')).toHaveCount(3);
  await checkScreen(page, 'Clinic loaded');

  await page.goto('/#sources');
  await page.locator('#source-q').fill('ankle');
  await page.locator('.source-row:visible summary').first().click();
  await checkScreen(page, 'source details');
});

test('enlarged text on a narrow screen still allows keyboard selection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#daily');
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await field.press('ArrowDown');
  const selected = page.locator('[role=option][aria-selected=true]');
  await expect(selected).toBeVisible();
  const choice = await selected.innerText();
  await field.press('Enter');
  await expect(field).toHaveValue(choice);
  await expect(field).toBeFocused();
  await checkScreen(page, 'selected suggestion');
});
