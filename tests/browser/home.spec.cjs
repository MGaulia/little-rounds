const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const titles = require('../../content/covers.json');

test('Home loads only today’s artwork and offers the rules and one way to start', async ({ page, isMobile }) => {
  const requested = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/covers/')) requested.push(path);
  });
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await page.goto('/');
  const { title, src, question } = await page.evaluate(() => {
    const item = Rounds.dailyCase(Rounds.dayKey());
    return { ...Rounds.covers[item.id], question: item.question };
  });
  const cover = page.locator('.focus-cover');
  const art = cover.locator('img.player');
  const heading = cover.getByRole('heading', { level: 1 });
  const action = cover.getByRole('link', { name: 'Start round' });
  await expect(heading).toHaveText(title);
  await expect(cover).not.toContainText(question);
  await expect(cover.locator('.edition')).toContainText('Daily round #10');
  await expect(cover.locator('time')).toHaveAttribute('datetime', '2026-12-14');
  await expect(cover.locator('time')).toHaveText('Monday, December 14');
  await expect(art).toHaveAttribute('alt', '');
  await expect(art).toHaveAttribute('fetchpriority', 'high');
  await art.evaluate(image => image.decode());
  expect(requested).toEqual([new URL(src, page.url()).pathname]);
  await expect(art).toBeInViewport({ ratio: 1 });
  await expect(action).toBeInViewport({ ratio: 1 });
  const image = await art.boundingBox();
  const label = await heading.boundingBox();
  if (isMobile) expect(image.y + image.height).toBeLessThan(label.y);
  else expect(image.x).toBeGreaterThan(label.x + label.width);
  const help = cover.getByRole('button', { name: 'How to play' });
  await help.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('You have five attempts.');
  await page.keyboard.press('Escape');
  await expect(help).toBeFocused();
  await action.press('Enter');
  await expect(page).toHaveURL('/#daily');
  await expect(page.getByRole('combobox')).toBeVisible();
  await expect(page.locator('.focus-cover, .player, .focus-foot')).toHaveCount(0);
});

test('each saved puzzle opens its own titled, fingerprinted WebP cover', async ({ page }) => {
  // This walks and decodes the entire catalog in Chromium.
  test.slow();
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await page.goto('/');
  const expected = {};
  const files = new Set();
  for (const [id, title] of Object.entries(titles)) {
    const bytes = readFileSync(`src/assets/covers/${id}.webp`);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    const src = `/covers/${hash}.webp`;
    expect(readFileSync('dist' + src).equals(bytes), id).toBe(true);
    expected[id] = { title, src };
    files.add(src);
  }
  expect(files.size).toBe(Object.keys(titles).length);
  expect(await page.evaluate(() => Rounds.covers)).toEqual(expected);
  const issues = await page.evaluate(async () => {
    const date = Rounds.dayKey();
    const key = 'little-rounds-v1';
    const issues = [];
    for (const { id } of Rounds.cases) {
      // Earlier releases can have a different puzzle saved for the same day.
      const daily = { [date]: { id, actions: [] } };
      localStorage.setItem(key, JSON.stringify({ daily }));
      window.dispatchEvent(new StorageEvent('storage', { key }));
      const { title, src } = Rounds.covers[id];
      const image = document.querySelector('.player');
      if (document.querySelector('#st-home-title').textContent !== title || image?.getAttribute('src') !== src) {
        issues.push(id + ' has the wrong cover');
        continue;
      }
      await image.decode().catch(() => issues.push(id + ' does not decode'));
      if (image.naturalWidth !== image.naturalHeight) issues.push(id + ' has the wrong aspect ratio');
      if (document.querySelector('.st-launch').getBoundingClientRect().bottom > innerHeight) {
        issues.push(id + ' pushes Start round below the viewport');
      }
      const root = document.documentElement;
      if (root.scrollWidth > innerWidth) issues.push(id + ' overflows');
      root.style.fontSize = '200%';
      if (root.scrollWidth > innerWidth) issues.push(id + ' overflows at 200%');
      root.style.fontSize = '';
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test('Home centers all four desktop links in one row and keeps mobile navigation in Menu', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator('.nav-pages a');
  await expect(links).toHaveText(['Daily', 'Practice', 'Clinic Q&A', 'Sources']);
  await expect(page.locator('[data-nav=home]')).toHaveAttribute('aria-current', 'page');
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
  const cover = page.locator('.focus-cover');
  const summary = cover.locator('.cover-result');
  await expect(summary).toContainText('Identified in 2 of 5 attempts');
  await expect(page.locator('.streak')).toContainText('1-day streak');
  await expect(summary).toContainText('Follow-up incorrect');
  await expect(cover).toContainText('New round at midnight, your time.');
  await expect(cover).not.toContainText(item.answer);
  await expect(cover).not.toContainText(item.followup.options[item.followup.correct]);
  await expect(cover.getByRole('link')).toHaveCount(1);
  const result = cover.getByRole('link', { name: 'View result' });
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
  await expect(summary).toHaveCount(0);
  await expect(cover.locator('.edition time')).toHaveAttribute('datetime', '2026-12-15');
  await expect(cover.getByRole('link', { name: 'Start round' })).toBeVisible();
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
    const cover = page.locator('.focus-cover .cover-result');
    await expect(cover).toContainText(outcome);
    await expect(page.locator('.streak')).toHaveCount(0);
    await expect(cover).toContainText('Follow-up correct');
    await expect(cover).not.toContainText('Identified in');
    expect(await cover.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  }
});
