const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await page.addInitScript(() => {
    const key = 'little-rounds-v1';
    if (!localStorage.getItem(key)) {
      const daily = { '2026-12-14': { id: 'lateral-ankle-sprain', actions: [] } };
      localStorage.setItem(key, JSON.stringify({ daily }));
    }
  });
  await page.goto('/#daily');
});

test('attempts distinguish guesses from skips and each miss appears once', async ({ page }) => {
  const marks = page.locator('.attempt-marks > span');
  const next = page.getByRole('button', { name: 'Next clue' });
  await expect(marks).toHaveCount(5);
  await expect(marks.first()).toHaveClass('current');
  await expect(next).toHaveAccessibleDescription('5 attempts left. A clue uses 1.');

  const field = page.getByRole('combobox');
  await field.fill('High ankle sprain');
  await field.press('Enter');
  await expect(marks.first()).toHaveClass('missed');
  await expect(marks.nth(1)).toHaveClass('current');
  await expect(next).toHaveAccessibleDescription('4 attempts left. A clue uses 1.');
  await expect(page.locator('#announcer')).toContainText('4 attempts left.');
  const verdict = page.getByText('High ankle sprain was incorrect.', { exact: true }).filter({ visible: true });
  await expect(verdict).toHaveCount(1);
  await page.locator('.clue-history summary').click();
  await expect(verdict).toHaveCount(1);
  await expect(page.locator('.clue-history .guess-feedback')).toBeVisible();

  await next.click();
  await page.reload();
  await expect(marks.first()).toHaveClass('missed');
  await expect(marks.nth(1)).toHaveClass('skipped');
  await expect(marks.nth(2)).toHaveClass('current');
  await expect(next).toHaveAccessibleDescription('3 attempts left. A clue uses 1.');
  const toggle = page.locator('#menu-toggle');
  await toggle.press('Enter');
  await expect(page.locator('#site-menu [data-action=skip-puzzle]')).toHaveCount(0);
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('dialog')).toContainText('You have five attempts.');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await next.click();
  await next.click();
  await expect(marks.last()).toHaveClass('current');
  await expect(page.locator('#announcer')).toContainText('1 attempt left.');
  await expect(page.locator('[data-action=skip]')).toHaveAccessibleDescription('Uses your last attempt.');
  await page.locator('[data-action=skip]').click();
  await expect(page.getByRole('dialog')).toContainText('You’ll see the answer and a follow-up question.');
  await page.locator('[data-action=finish]').click();
  await expect(page.locator('#identification')).toContainText('Answer revealed');
  await expect(page.locator('#clinic-prompt')).toBeVisible();
  await expect(page.locator('.round-fireworks, [data-action=continue-followup]')).toHaveCount(0);
  await expect(page.locator('.solved')).toHaveCount(0);
  await expect(marks).toHaveCount(0);
});

test('an incorrect final guess goes straight to the decision without celebrating', async ({ page }) => {
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next clue' }).click();
  const field = page.getByRole('combobox');
  await field.fill('High ankle sprain');
  await field.press('Enter');
  await expect(page.locator('#identification')).toContainText('Unsolved');
  await expect(page.locator('#final-miss')).toContainText('High ankle sprain');
  await expect(page.locator('#clinic-prompt')).toBeVisible();
  await expect(page.locator('.round-fireworks, [data-action=continue-followup]')).toHaveCount(0);
});

test('enlarged attempt marks reflow and a correct guess gets success feedback', async ({ page }) => {
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  await page.locator('[data-action=skip]').click();
  await expect(page.locator('.attempt-marks .skipped')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await page.getByRole('combobox').fill('Lateral ankle sprain');
  await page.getByRole('combobox').press('Enter');
  await expect(page.locator('#identification.solved')).toContainText('Identified in 2 of 5');
  await expect(page.locator('.round-steps .solved')).toBeVisible();
  await expect(page.locator('#result-heading')).toHaveText('Correct!');
  await expect(page.locator('#identified-answer')).toHaveText('Lateral ankle sprain');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('a short viewport fits the celebration and Continue together', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.evaluate(() => document.fonts.ready);
  const field = page.getByRole('combobox');
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await expect(page.locator('.round-fireworks svg')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Continue to follow-up' })).toBeInViewport({ ratio: 1 });
});
