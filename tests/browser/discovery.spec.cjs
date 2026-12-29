const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const sample = require('../../content/puzzles/pediatric-balance-scale.json');
const origin = 'https://playlittlerounds.com';
const guide = '/how-to-play/';
const about = '/about/';
const examples = '/examples/';
const guideName = 'How to play Little Rounds';

async function checkWidth(page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test.describe('Public pages without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('Privacy and the guide link to each other with a keyboard and enlarged text', async ({ page }) => {
    await page.goto(guide);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await checkWidth(page);
    await page.getByRole('link', { name: 'Privacy', exact: true }).press('Enter');
    await expect(page).toHaveURL(guide + '#privacy');
    await expect(page.getByRole('heading', { name: /Privacy/ })).toBeInViewport();
    await checkWidth(page);
    await page.keyboard.press('Tab');
    const back = page.getByRole('link', { name: 'Back to the guide' });
    await expect(back).toBeFocused();
    await back.press('Enter');
    await expect(page.locator('h1')).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Privacy', exact: true })).toBeInViewport();
  });

  test('The sample shows the follow-up without its answer and explains how to report a correction', async ({ page }) => {
    await page.goto(guide + '#sample-case');
    const article = page.getByRole('article');
    await expect(article).toContainText('When should the therapist stop the timer?');
    await expect(article).not.toContainText(sample.followup.options[sample.followup.correct]);
    await expect(article).not.toContainText(sample.followup.rationale);
    const owner = 'https://github.com/MGaulia';
    await expect(article.getByRole('link', { name: 'case-writing checklist' }))
      .toHaveAttribute('href', owner + '/little-rounds/blob/main/CONTRIBUTING.md#item-writing-checklist');
    await expect(article.getByRole('link', { name: 'MGaulia' })).toHaveAttribute('href', owner);
    const correction = article.getByRole('link', { name: /suggest a correction on GitHub/i });
    await expect(correction).toHaveAttribute('href', owner + '/little-rounds/issues/new?template=clinical-correction.md');
    await expect(article).toContainText(/public\. Leave out patient details\.\s*Sign in to suggest a correction on GitHub/);
  });

  test('The guide links to About and back at enlarged text sizes', async ({ page }) => {
    await page.goto(guide);
    await page.locator('article a[href="/about/"]').press('Enter');
    await expect(page).toHaveURL(about);
    await checkWidth(page);
    const brand = await page.locator('header .st-brand').boundingBox();
    const play = await page.locator('header .st-launch').boundingBox();
    expect(play.y).toBeLessThan(brand.y + brand.height);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await checkWidth(page);
    await expect(page.locator('h1')).toHaveText('About Little Rounds');
    await page.getByRole('link', { name: 'How to play', exact: true }).press('Enter');
    await expect(page).toHaveURL(guide);
  });

  test('Worked examples reveal independent explanations and sources from the keyboard', async ({ page }) => {
    await page.goto(guide);
    await page.locator('article a[href="/examples/"]').press('Enter');
    await expect(page).toHaveURL(examples);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await checkWidth(page);
    await expect(page.locator('details[open]')).toHaveCount(0);
    for (const [id, answer, source] of [
      ['rattle', 'hand-to-hand transfer', 'https://www.cdc.gov/act-early/milestones/9-months.html'],
      ['cycling', 'Alex reports vigorous effort', 'https://www.cdc.gov/physical-activity-basics/guidelines/children.html'],
    ]) {
      const section = page.locator(`section[aria-labelledby="${id}"]`);
      const summary = section.locator('summary');
      const width = await summary.evaluate(el => el.offsetWidth);
      await summary.press('Enter');
      expect(await summary.evaluate(el => el.offsetWidth)).toBe(width);
      await expect(section.getByText(answer, { exact: false })).toBeVisible();
      await expect(section.getByRole('link')).toHaveAttribute('href', source);
      await checkWidth(page);
      await summary.press('Space');
      await expect(section.getByRole('link')).toHaveCount(0);
    }
    await page.getByRole('link', { name: 'How to play', exact: true }).press('Enter');
    await expect(page).toHaveURL(guide);
  });

  test('The sitemap lists the readable public pages with their canonical URLs', async ({ page, request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.ok()).toBe(true);
    const rules = await robots.text();
    expect(rules).toContain('Sitemap: ' + origin + '/sitemap.xml');
    expect(rules).not.toMatch(/^Disallow:\s*\//im);
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const urls = await page.evaluate(xml => {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      return Array.from(doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'),
        loc => loc.textContent);
    }, await sitemap.text());
    const pages = [
      { path: '/', content: /pediatric physiotherapy/i },
      { path: guide, content: /Wordle/i },
      { path: about, content: /free daily pediatric physiotherapy game/i },
      { path: examples, content: /fictional pediatric physiotherapy cases/i },
    ];
    expect(urls.sort()).toEqual(pages.map(({ path }) => origin + path).sort());
    const titles = new Set();
    const descriptions = new Set();
    for (const { path, content } of pages) {
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
      await expect(page.locator('footer')).toHaveCount(0);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await page.locator('main').innerText()).toMatch(content);
      await expect(page).toHaveTitle(/Little Rounds/);
      const title = await page.title();
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
      titles.add(title);
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      expect(description).toMatch(/\S/);
      descriptions.add(description);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', origin + path);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + path);
      const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      const webPage = data['@graph'].find(item => item.url === origin + path && item.name === title);
      expect(webPage['@type']).toBe(path === about ? 'AboutPage' : 'WebPage');
      expect(data['@graph']).toContainEqual(expect.objectContaining({ url: origin + path, name: title, description }));
      await expect(page.locator('head link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/favicon.svg');
      const searchIcon = page.locator('head link[rel="icon"][type="image/png"]');
      await expect(searchIcon).toHaveAttribute('href', '/icon-192.png');
      await expect(searchIcon).toHaveAttribute('sizes', '192x192');
      const verification = page.locator('head meta[name="google-site-verification"]');
      if (path === '/') {
        await expect(page.locator('.masthead .st-nav')).toBeHidden();
        expect(webPage.mainEntity).toMatchObject({
          '@type': 'Game', '@id': origin + '/#game', isAccessibleForFree: true,
          sameAs: 'https://github.com/MGaulia/little-rounds',
          subjectOf: pages.slice(1).map(({ path }) => ({ '@id': origin + path })),
        });
        await expect(verification).toHaveAttribute('content', /\S/);
        expect(data['@graph']).toContainEqual(expect.objectContaining({
          '@type': 'WebSite', name: 'Little Rounds', url: origin + '/',
        }));
        const help = page.getByRole('main').getByRole('link', { name: guideName });
        await expect(help).toHaveAttribute('href', guide);
        await expect(help).toBeVisible();
        await expect(page.locator('main a[href="/examples/"]')).toBeVisible();
        await expect(page.locator('main a[href="/about/"]')).toBeVisible();
      } else {
        expect(webPage.about['@id']).toBe(origin + '/#game');
        if (path === guide) {
          await expect(page.locator('main blockquote')).toContainText(sample.question);
          await expect(page.locator('main')).toContainText(sample.clues[0].text);
          await expect(page.locator('main')).toContainText('no letter grid');
        } else if (path === about) {
          expect(webPage.mainEntity['@id']).toBe(origin + '/#game');
          await expect(page.locator('main a[href="/how-to-play/"]')).toBeVisible();
        }
        if (path !== examples) await expect(page.locator('main a[href="/examples/"]')).toBeVisible();
        await expect(page.locator('main')).not.toContainText(sample.answer);
        await expect(page.locator('main')).toContainText('Independent clinical review is pending');
        await expect(page.locator('main a[href="/#sources"]')).toBeVisible();
        await expect(verification).toHaveCount(0);
        await expect(page.locator('header a[href="/#daily"]')).toBeVisible();
        await expect(page.locator('main a[href="/#daily"]')).toBeVisible();
        await expect(page.locator('main a[href="/#practice"]')).toBeVisible();
      }
      await checkWidth(page);
    }
    expect(titles.size).toBe(pages.length);
    expect(descriptions.size).toBe(pages.length);
  });
});

test('Help links to the sample in the original HTML and opens it without losing the game', async ({ page }) => {
  await page.goto('/#daily');
  const link = page.locator('dialog a[href="/how-to-play/#sample-case"]');
  await expect(link).toHaveCount(1);
  await expect(link).toBeHidden();
  await page.getByRole('combobox').fill('bal');
  await page.keyboard.press('Escape');
  await page.locator('#menu-toggle').press('Enter');
  await page.getByRole('button', { name: 'How to play' }).press('Enter');
  await expect(link).toBeVisible();
  const opened = page.waitForEvent('popup');
  await link.press('Enter');
  const tab = await opened;
  await expect(tab).toHaveURL(guide + '#sample-case');
  await expect(tab.getByRole('heading', { name: 'A sample case' })).toBeInViewport();
  await tab.close();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox')).toHaveValue('bal');
});

test('Both worked examples are accessible and leave game progress alone', async ({ page }) => {
  await page.goto(examples);
  await page.locator('#main summary').first().click();
  await page.locator('#main summary').last().click();
  await expect(page.locator('details[open]')).toHaveCount(2);
  await checkWidth(page);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
});

test('About is accessible and links directly to the daily round', async ({ page }) => {
  await page.goto(about);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations).toEqual([]);
  await page.getByRole('link', { name: 'Play today’s round' }).press('Enter');
  await expect(page).toHaveURL('/#daily');
  await expect(page.getByRole('combobox')).toBeVisible();
  await expect(page.locator('body a[href="/about/"]')).toHaveCount(0);
});

test('Home and the guide link to each other without adding links during play', async ({ page }) => {
  await page.goto(guide);
  await expect(page.locator('footer')).toHaveCount(0);
  await checkWidth(page);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations).toEqual([]);

  const extras = page.locator('footer, body a[href="/about/"], body a[href="/examples/"]');
  const help = page.locator(`body a[href="${guide}"]`);
  await page.locator('main a[href="/#daily"]').press('Enter');
  await expect(page).toHaveURL('/#daily');
  await expect(page.getByRole('combobox')).toBeVisible();
  await expect(extras).toHaveCount(0);
  await expect(help).toHaveCount(0);
  await page.locator('a[data-nav="home"]').press('Enter');
  await expect(page).toHaveURL('/#home');
  await expect(page.locator('.st-launch')).toBeVisible();
  const footer = page.locator('main footer');
  await expect(footer.getByRole('link', { name: 'Worked cases' })).toHaveAttribute('href', examples);
  await expect(footer.getByRole('link', { name: 'About Little Rounds' })).toHaveAttribute('href', about);
  const openMenu = async () => {
    await page.locator('#menu-toggle').press('Enter');
    await expect(help).toHaveAccessibleName('Game guide');
    await expect(help).toBeVisible();
  };
  await openMenu();
  const title = await page.locator('meta[property="og:title"]').getAttribute('content');
  expect(title).toMatch(/daily pediatric physiotherapy puzzle/i);
  await expect(page).toHaveTitle(title);
  await expect(page.locator('head link[rel="help"]')).toHaveAttribute('href', guide);

  await page.goto('/');
  await expect(page).toHaveTitle(title);
  await expect(footer.getByRole('link')).toHaveCount(2);
  await expect(page.getByRole('main')).toContainText('daily pediatric physiotherapy puzzle');
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await checkWidth(page);
  await openMenu();
  await help.press('Enter');
  await expect(page).toHaveURL(guide);
  await expect(page.getByRole('heading', { name: guideName })).toBeVisible();
  await page.locator('header a[href="/"]').press('Enter');
  await expect(page).toHaveURL('/');
  await openMenu();
  await help.press('Enter');
  await page.locator('main a[href="/#practice"]').press('Enter');
  await expect(page).toHaveURL('/#practice');
  await expect(extras).toHaveCount(0);
  await expect(help).toHaveCount(0);
});
