const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

test('Home centers all four desktop links in one row and keeps mobile navigation in Menu', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator('.nav-pages a');
  if (isMobile) {
    await expect(links.first()).toBeHidden();
    await page.locator('#menu-toggle').click();
    await expect(page.locator('#site-menu .nav-pages a')).toHaveCount(4);
    await expect(links.last()).toBeVisible();
    return;
  }
  for (const width of [1024, 1300, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await links.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(4);
    expect(new Set(boxes.map(box => box.top)).size).toBe(1);
    expect((boxes[0].left + boxes[3].right) / 2).toBeCloseTo(width / 2, 0);
  }
});

test('Home separates the daily outcomes without spoilers until local midnight', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T07:59:00Z')); // Dec 14 in Los Angeles
  await page.goto('/#daily');
  const item = await page.evaluate(() => Rounds.dailyCase(Rounds.dayKey()));
  await page.locator('[data-action=skip]').click();
  const field = page.getByRole('combobox');
  await field.fill(item.answer);
  await field.press('Enter');
  await expect(page.locator('#identified-answer')).toHaveText(item.answer);
  await page.getByRole('button', { name: 'Continue to follow-up' }).click();
  const missed = (item.followup.correct + 1) % 3;
  await page.locator('.clinic-choice').nth(missed).click();

  await page.goto('/#home');
  const cover = page.getByRole('region', { name: 'Round complete' });
  await expect(cover).toContainText('Identified in 2 of 5 attempts');
  await expect(page.locator('.streak')).toContainText('1-day streak');
  await expect(cover).toContainText('Follow-up incorrect');
  await expect(cover).toContainText('New round at midnight, your time.');
  await expect(cover).not.toContainText(item.answer);
  await expect(cover).not.toContainText(item.followup.options[item.followup.correct]);
  await expect(cover.getByRole('link')).toHaveCount(1);
  const result = cover.getByRole('link', { name: 'View today’s result' });
  await expect(result).toBeInViewport({ ratio: 1 });
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(scan.violations).toEqual([]);

  await result.press('Enter');
  await expect(page.locator('#result-heading')).toHaveText('Follow-up incorrect');
  await expect(page.locator('#picked-answer')).toContainText(item.followup.options[missed]);
  await expect(page.locator('#followup-step.incorrect')).toHaveText('Follow-up');
  await expect(page.locator('.round-fireworks')).toHaveCount(0);
  await page.goto('/#home');
  await page.clock.setFixedTime(new Date('2026-12-15T08:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(cover).toBeHidden();
  await expect(page.getByRole('link', { name: 'Play the daily round' })).toBeVisible();
});

test('a correct follow-up does not turn a revealed or unsolved case into a win', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await page.goto('/');
  for (const outcome of ['Answer revealed', 'Unsolved']) {
    await page.evaluate(reveal => {
      const date = Rounds.dayKey();
      const item = Rounds.dailyCase(date);
      const miss = Rounds.cases.find(c => c.id !== item.id);
      const actions = [null, null, null, null, reveal ? null : miss.id];
      const daily = { [date]: { id: item.id, actions, followupAnswer: item.followup.correct } };
      localStorage.setItem('little-rounds-v1', JSON.stringify({ daily }));
    }, outcome === 'Answer revealed');
    await page.reload();
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await page.evaluate(() => document.fonts.ready);
    const cover = page.getByRole('region', { name: 'Round complete' });
    await expect(cover).toContainText(outcome);
    await expect(page.locator('.streak')).toHaveCount(0);
    await expect(cover).toContainText('Follow-up correct');
    await expect(cover).not.toContainText('Identified in');
    expect(await cover.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  }
});
