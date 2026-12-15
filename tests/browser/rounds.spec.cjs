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

async function openAnkleCase(page) {
  // Keep the same case even when an addition changes the daily rotation.
  await page.addInitScript(() => {
    const key = 'little-rounds-v1';
    if (!localStorage.getItem(key)) {
      const daily = { '2026-12-14': { id: 'lateral-ankle-sprain', actions: [] } };
      localStorage.setItem(key, JSON.stringify({ daily }));
    }
  });
  await page.goto('/#daily');
}

test('a correct guess and its score stay visible on solve and resume', async ({ page }) => {
  await openAnkleCase(page);
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await expect(page.getByRole('option').first()).toHaveText(/ankle sprain/i);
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
  await expect(page.locator('#practice-count')).toHaveText('No matching cases');
  await checkScreen(page, 'no practice matches');
  await page.locator('[data-action=clear-practice]').click();
  await page.locator('#practice-answers').check();
  await page.locator('#practice-search').fill('GMFM');
  await expect(page.locator('#practice-option-0')).toHaveAttribute('data-case', 'gmfm');

  await page.route('**/clinic-questions.*.json', route => route.abort(), { times: 1 });
  await page.goto('/#questions');
  const retry = page.locator('[data-action=reload-clinic]');
  await expect(retry).toBeVisible();
  await checkScreen(page, 'Clinic failed to load');
  await retry.press('Enter');
  await expect(page.locator('.clinic-choice')).toHaveCount(3);
  await checkScreen(page, 'Clinic loaded');
  const browse = page.locator('.clinic-navigation summary');
  await browse.click();
  await page.locator('#clinic-search').fill('xyzzy');
  await browse.click();
  await expect(page.locator('#clinic-filter-status')).toContainText('No matches');
  await page.locator('#clinic-filter-summary button').click();
  await expect(page.locator('#clinic-filter-summary')).toBeHidden();

  await page.goto('/#sources');
  await page.locator('#source-q').fill('ankle');
  const ankle = page.locator('#source-row-lateral-ankle-sprain');
  await ankle.locator('summary').click();
  await page.locator('#source-q').fill('lateral ankle');
  await expect(ankle).toHaveJSProperty('open', true);
  await page.goto('/#home');
  await page.goBack();
  await expect(ankle).toHaveJSProperty('open', true);
  await checkScreen(page, 'source details');
});

test('enlarged text on a narrow screen still allows keyboard selection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openAnkleCase(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const field = page.getByRole('combobox');
  await field.fill('ankle');
  await field.press('Enter');
  await expect(page.locator('#form-error')).toBeInViewport({ ratio: 1 });
  await field.press('Escape');
  await field.press('ArrowDown');
  const selected = page.locator('[role=option][aria-selected=true]');
  await expect(selected).toBeVisible();
  const choice = await selected.innerText();
  await field.press('Enter');
  await expect(field).toHaveValue(choice);
  await expect(field).toBeFocused();
  await checkScreen(page, 'selected suggestion');
});

test('a different answer type needs confirmation and the new verdict is visible', async ({ page }) => {
  await openAnkleCase(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const field = page.getByRole('combobox');
  await field.fill('AFO');
  await field.press('Enter');
  await expect(page.locator('#form-error')).toContainText('Different answer type');
  await expect(page.locator('#form-error')).toBeInViewport({ ratio: 1 });
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await expect(page.locator('.result-kicker')).toContainText('Solved in 1 of 5');
  const correct = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').followup.correct);
  await page.locator('.clinic-choice').nth((correct + 1) % 3).click();
  const verdict = page.locator('.chosen-answer strong');
  await expect(verdict).toHaveText('Case follow-up · Incorrect');
  await expect(verdict).toBeInViewport({ ratio: 1 });
});

test('a blocked draft save warns next to the field and keeps the round playable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'QuotaExceededError'); };
  });
  await page.goto('/#daily');
  const field = page.getByRole('combobox');
  await field.focus();
  await field.fill('ankle');
  const warning = page.locator('#storage-warning');
  await expect(warning).toContainText('Keep this tab open');
  await expect(warning).toBeInViewport({ ratio: 1 });
  const answer = await page.evaluate(() => Rounds.dailyCase(Rounds.dayKey()).answer);
  await field.fill(answer);
  await field.press('Enter');
  await expect(page.locator('#result-heading')).toHaveText(answer);
  await expect(warning).toHaveCount(1);
});
