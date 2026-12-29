const { test, expect } = require('@playwright/test');
const path = require('node:path');

const game = 'https://playlittlerounds.com';
const endpoint = 'https://little-rounds-counts.mgmgmgmgmgmgmgmgmg.chatgpt.site/count';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  // Exercise the production origin without contacting either public service.
  await page.context().route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== 'GET' || ![game, 'https://preview.playlittlerounds.com'].includes(url.origin)) {
      return route.abort();
    }
    return route.fulfill({ path: path.join('dist', url.pathname, url.pathname.endsWith('/') ? 'index.html' : '') });
  });
  await page.addInitScript(() => {
    const fetch = window.fetch;
    window.sent = [];
    window.fetch = async (url, init) => {
      if (init?.method !== 'POST') return fetch(url, init);
      window.sent.push({ url, ...init });
      throw new TypeError('Counter blocked');
    };
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(text) {
        if (window.denyCopy) throw new Error('Copy denied');
        window.copied = text;
      }
    } });
  });
});

test('the public guide explains the counts and both ways to opt out', async ({ page }) => {
  await page.goto(game);
  const href = await page.locator('link[rel="privacy-policy"]').getAttribute('href');
  await page.locator('#menu-toggle').press('Enter');
  await page.locator('#site-menu').getByRole('button', { name: 'How to play' }).press('Enter');
  const privacy = page.getByRole('link', { name: /Privacy and how to opt out/ });
  await expect(privacy).toHaveAttribute('href', href);
  const tab = page.waitForEvent('popup');
  await privacy.press('Enter');
  const guide = await tab;
  await expect(guide).toHaveURL(game + '/how-to-play/#privacy');
  const section = guide.locator('#privacy');
  await expect(section.getByRole('heading', { name: /Privacy/ })).toBeInViewport();
  await expect(section.getByText(/Global Privacy Control or Do Not Track/)).toBeInViewport();
  // Fragment scrolling rounds to whole pixels, while text layout can end at a fractional pixel.
  await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1);
  await expect(section).toContainText('without cookies or player IDs');
  await expect(section).toContainText('IP address');
  await guide.close();
  await expect(page.getByRole('dialog')).toBeVisible();
  await checkCounts(page);
});

async function checkCounts(page, ...names) {
  expect(await page.evaluate(() => window.sent)).toEqual(names.map(body => ({
    url: endpoint, method: 'POST', body, headers: { 'Content-Type': 'text/plain' },
    credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', keepalive: true
  })));
}

async function answer(page, correct) {
  const choices = page.locator('.clinic-choice');
  const index = await choices.first().evaluate(button => {
    const id = button.dataset.case;
    return (Rounds.byId.get(id) || Rounds.questions.find(item => item.id === id)).followup.correct;
  });
  await choices.nth(correct ? index : (index + 1) % 3).click();
}

test('Daily counts only accepted actions and successful copies even if counting fails', async ({ page }) => {
  await page.goto(game + '/#daily');
  const field = page.getByRole('combobox');
  await field.fill('private draft');
  await field.press('Enter');
  await checkCounts(page);
  await field.fill(await page.evaluate(() => Rounds.dailyCase(Rounds.dayKey()).answer));
  await field.press('Enter');
  await checkCounts(page, 'daily_start', 'daily_solved');
  await page.reload();
  await answer(page, false);
  const copy = page.getByRole('button', { name: 'Copy result' });
  const result = 'Little Rounds · Pediatric physiotherapy puzzle\nDaily #10 · Solved in 1 of 5\n🟩\nhttps://playlittlerounds.com/';
  await page.evaluate(() => { window.denyCopy = true; });
  await copy.press('Enter');
  const fallback = page.locator('#share-copy');
  await expect(fallback).toBeFocused();
  await expect(fallback).toHaveValue(result);
  expect(await fallback.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd))).toBe(result);
  await page.keyboard.press('Escape');
  await expect(copy).toBeFocused();
  await checkCounts(page, 'daily_incorrect');
  await page.evaluate(() => { window.denyCopy = false; });
  await copy.click();
  await expect(page.locator('#share-state')).toContainText('copied');
  expect(await page.evaluate(() => window.copied)).toBe(result);
  await checkCounts(page, 'daily_incorrect', 'daily_copy');
  await page.reload();
  await expect(copy).toBeVisible();
  await checkCounts(page);
});

test('Practice counts one start across clues and a reload, then the reveal and decision', async ({ page }) => {
  await page.addInitScript(() => {
    const practice = { id: 'adolescent-hallux-valgus', actions: [] };
    if (!localStorage.getItem('little-rounds-v1')) localStorage.setItem('little-rounds-v1', JSON.stringify({ practice }));
  });
  await page.goto(game + '/#play');
  const next = page.getByRole('button', { name: 'Next clue' });
  await next.click();
  await checkCounts(page, 'practice_start');
  await page.reload();
  for (let i = 0; i < 3; i++) await next.click();
  await expect(next).toHaveCount(0);
  await checkCounts(page);
  await page.getByRole('combobox').fill('Pediatric trigger thumb');
  await page.getByRole('combobox').press('Enter');
  await answer(page, true);
  await page.getByRole('button', { name: 'Copy result' }).click();
  expect(await page.evaluate(() => window.copied)).toBe(
    'Little Rounds · Pediatric physiotherapy puzzle\nPractice · Unsolved in 5\n⏭⏭⏭⏭🟪\nhttps://playlittlerounds.com/'
  );
  await checkCounts(page, 'practice_revealed', 'practice_correct', 'practice_copy');
});

test('Clinic Q&A and sessions count decisions once, including after navigation', async ({ page }) => {
  await page.goto(game + '/#questions');
  await answer(page, true);
  await page.goto(game + '/#sessions');
  await page.getByRole('button', { name: 'Start session' }).click();
  await answer(page, false);
  await page.goto(game + '/#questions');
  await checkCounts(page, 'clinic_correct', 'clinic_incorrect');
});

test('counts stay off for other origins, offline play and privacy signals', async ({ page }) => {
  for (const signals of [null, { onLine: false }, { doNotTrack: '1' }, { globalPrivacyControl: true }]) {
    const origin = signals ? game : 'https://preview.playlittlerounds.com';
    await page.goto(origin + '/#daily');
    await page.evaluate(settings => {
      for (const [key, value] of Object.entries(settings || {})) Object.defineProperty(navigator, key, { value });
    }, signals);
    await page.getByRole('button', { name: 'Next clue' }).click();
    await expect(page.locator('.clue-list > li')).toHaveCount(2);
    await checkCounts(page);
    await page.evaluate(() => localStorage.clear());
    await page.goto('about:blank');
  }
});
