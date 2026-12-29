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

test('clues and missed guesses stay in order through a reload and a final solve', async ({ page, isMobile }) => {
  const clues = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').clues.map(c => c.text));
  const rows = page.locator('.clue-list > li');
  const misses = page.locator('.tries li');
  await expect(rows).toHaveText(clues.slice(0, 1));
  const marks = page.locator('.attempt-marks > span');
  const next = page.getByRole('button', { name: 'Next clue' });
  const meter = page.locator('.skip-line .marks');
  await expect(marks).toHaveCount(5);
  await expect(marks.first()).toHaveClass('current');
  await expect(meter).toHaveAccessibleName('5 attempts left.');
  await expect(page.locator('.skip-line')).toHaveText('Next clue', { useInnerText: true });
  await expect(next).not.toHaveAttribute('title');
  await expect(page.locator('#skip-cost')).toBeHidden();
  await expect(next).toHaveAccessibleDescription('5 attempts left. A clue uses 1.');
  const bookmark = page.locator('#round-bookmark .bookmark');
  await bookmark.click();

  const field = page.getByRole('combobox');
  await field.fill('High ankle sprain');
  await field.press('Enter');
  await expect(marks.first()).toHaveClass('missed');
  await expect(marks.nth(1)).toHaveClass('current');
  await expect(next).toHaveAccessibleDescription('4 attempts left. A clue uses 1.');
  await expect(page.locator('#announcer')).toContainText('4 attempts left.');
  await expect(isMobile ? page.locator('#current-clue') : field).toBeFocused();
  await expect(page.locator('#current-clue')).toHaveCSS('outline-style', 'none');
  await expect(rows).toHaveText(clues.slice(0, 2));
  await expect(misses).toHaveText(['High ankle sprain']);
  await expect(field).toHaveValue('');
  await expect(page.locator('.skip-line + .tries')).toHaveAccessibleName('Incorrect guesses');

  await field.fill('Lateral');
  await field.press('Escape');
  await next.click();
  await expect(field).toHaveValue('Lateral');
  await page.locator('.st-brand').press('Enter');
  await expect(page.locator('.st-how')).toHaveText('Clue 3 of 5');
  await expect(page.locator('.focus-cover')).not.toContainText('High ankle sprain');
  await page.reload();
  await page.getByRole('link', { name: 'Resume round' }).press('Enter');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(field).toHaveValue('Lateral');
  await expect(rows).toHaveText(clues.slice(0, 3));
  await expect(misses).toHaveText(['High ankle sprain']);
  await expect(marks.first()).toHaveClass('missed');
  await expect(marks.nth(1)).toHaveClass('skipped');
  await expect(marks.nth(2)).toHaveClass('current');
  await expect(meter).toHaveAccessibleName('3 attempts left.');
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
  await expect(meter).toHaveAccessibleName('1 attempt left.');
  await expect(page.locator('.last-note')).toHaveText('Last guess');
  await expect(page.locator('#announcer')).toContainText('1 attempt left.');
  await expect(rows).toHaveText(clues);
  await expect(page.locator('[data-action=skip], [data-action=finish]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Reveal answer/i })).toHaveCount(0);
  await expect(field).toBeInViewport({ ratio: 1 });

  // A duplicate must not spend the player's last attempt.
  await field.fill('High ankle sprain');
  await field.press('Enter');
  await expect(page.locator('#form-error')).toContainText('already tried');
  await expect(misses).toHaveText(['High ankle sprain']);
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await expect(page.locator('#result-heading')).toHaveText('Correct!');
  await expect(page.locator('#identification')).toContainText('Identified in 5 of 5');
  await expect(page.locator('.scoreline')).toHaveText('Solved in 5 of 5');
  await expect(marks).toHaveCount(0);
});

test('only the new clue animates and all clues settle to the same styling', async ({ page }) => {
  const next = page.getByRole('button', { name: 'Next clue' });
  // Inspect the animations in the click task, before a short transition can finish.
  const advance = () => next.evaluate(button => {
    button.click();
    return [...document.querySelectorAll('.clue-list > li')].map(row =>
      row.getAnimations({ subtree: true }).length > 0);
  });
  expect(await advance()).toEqual([false, false]); // Reduced motion by default.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await advance()).toEqual([false, false, true]);
  const styles = await page.locator('.clue-list > li').evaluateAll(async rows => {
    await Promise.all(rows.flatMap(row => row.getAnimations({ subtree: true }).map(a => a.finished)));
    return rows.map(row => {
      const text = getComputedStyle(row.querySelector('.clue-text'));
      return [getComputedStyle(row).backgroundColor, text.backgroundColor, text.color, text.font];
    });
  });
  expect(styles).toEqual([styles[0], styles[0], styles[0]]);
});

test('five incorrect guesses go straight to the decision without celebrating', async ({ page }) => {
  const field = page.getByRole('combobox');
  const guesses = ['Jones fracture', 'Mallet finger', 'Meniscal tear', 'Pulled elbow', 'High ankle sprain'];
  for (const [index, answer] of guesses.entries()) {
    await expect(page.locator('.tries li')).toHaveText(guesses.slice(0, index));
    await expect(page.locator('.clue-list > li')).toHaveCount(index + 1);
    await field.fill(answer);
    await field.press('Enter');
  }
  await expect(page.locator('#identification')).toContainText('Unsolved');
  await expect(page.locator('.scoreline')).toHaveText('Out of attempts. The answer was');
  await expect(page.locator('#result-heading')).toHaveText('Lateral ankle sprain');
  await expect(page.locator('#result-heading')).toBeFocused();
  await expect(page.locator('#result-heading')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#final-miss')).toContainText('High ankle sprain');
  await expect(page.locator('#clinic-prompt')).toBeVisible();
  await expect(page.locator('.round-fireworks, [data-action=continue-followup], .solved, .attempt-marks')).toHaveCount(0);
});

test('enlarged attempt marks reflow and a correct guess gets success feedback', async ({ page }) => {
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  await page.locator('[data-action=skip]').click();
  await expect(page.locator('.attempt-marks .skipped')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await page.getByRole('combobox').fill('Lateral ankle sprain');
  await page.getByRole('combobox').press('Enter');
  await expect(page.locator('#identification.solved')).toContainText('Identified in 2 of 5');
  await expect(page.locator('.round-steps')).toBeHidden();
  await expect(page.locator('.scoreline')).toHaveText('Solved in 2 of 5');
  await expect(page.locator('.scoreline')).toBeVisible();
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

async function waitForLayout(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function openAtDoubleSize(page) {
  await page.setViewportSize({ width: 320, height: 568 });
  // Apply the text preference before the game runs, including after reload.
  await page.addInitScript(() => {
    function enlarge() {
      if (!document.documentElement) return;
      document.documentElement.style.fontSize = '200%';
      observer.disconnect();
    }
    const observer = new MutationObserver(enlarge);
    observer.observe(document, { childList: true });
    enlarge();
  });
  await page.reload();
  await waitForLayout(page);
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
}

test('Next clue keeps the focused clue fully on screen at 320 × 568 with double text', async ({ page, isMobile }) => {
  await openAtDoubleSize(page);
  const next = page.getByRole('button', { name: 'Next clue' });
  if (isMobile) await next.tap();
  else await next.click();
  await waitForLayout(page);
  const clue = page.locator('#current-clue');
  const secondClue = await page.evaluate(() => Rounds.byId.get('lateral-ankle-sprain').clues[1].text);
  await expect(clue).toHaveText(secondClue);
  await expect(clue).toBeFocused();
  await expect(clue).toBeInViewport({ ratio: 1 });
});

test('reloading before Continue keeps the focused follow-up visible at double text', async ({ page }) => {
  await openAtDoubleSize(page);
  const field = page.getByRole('combobox');
  await field.fill('Lateral ankle sprain');
  await field.press('Enter');
  await expect(page.locator('#result-heading')).toHaveText('Correct!');
  await waitForLayout(page);
  await page.reload();
  await waitForLayout(page);
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  const prompt = page.locator('#clinic-prompt');
  await expect(prompt).toBeFocused();
  await expect(prompt).toBeInViewport({ ratio: 1 });
});
