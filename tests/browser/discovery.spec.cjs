const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const origin = 'https://playlittlerounds.com';
const guides = [
  { path: '/how-to-play/', content: /Wordle/i, destination: '/#daily' },
  { path: '/about/', content: /independent (?:clinical )?review.*pending/i, destination: '/#sources' },
];

async function checkWidth(page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test.describe('Public pages without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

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
    const pages = [{ path: '/', content: /pediatric physiotherapy/i }, ...guides];
    expect(urls.sort()).toEqual(pages.map(({ path }) => origin + path).sort());
    const titles = new Set();
    const descriptions = new Set();
    for (const { path, content } of pages) {
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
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
      expect(data['@graph']).toContainEqual(expect.objectContaining({ url: origin + path, name: title, description }));
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
      if (path === '/') {
        expect(data['@graph']).toContainEqual(expect.objectContaining({
          '@type': 'WebSite', name: 'Little Rounds', url: origin + '/',
        }));
        for (const guide of guides) await expect(page.locator(`footer a[href="${guide.path}"]`)).toBeVisible();
      } else {
        await expect(page.locator('footer a[href="/#daily"]')).toBeVisible();
      }
      await checkWidth(page);
    }
    expect(titles.size).toBe(3);
    expect(descriptions.size).toBe(3);
  });
});

test('Home keeps its descriptive title and keyboard links from the guides reach the game', async ({ page }) => {
  await page.goto('/');
  // The initial title and the social title match even with scripting disabled.
  const title = await page.locator('meta[property="og:title"]').getAttribute('content');
  expect(title).toMatch(/daily pediatric physiotherapy puzzle/i);
  for (const { path, destination } of guides) {
    await expect(page).toHaveTitle(title);
    const link = page.locator(`footer a[href="${path}"]`);
    await expect(link).toBeVisible();
    await link.press('Enter');
    await expect(page).toHaveURL(path);
    await checkWidth(page);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations).toEqual([]);
    await page.locator(`a[href="${destination}"]`).first().press('Enter');
    await expect(page).toHaveURL(destination);
    await expect(page.locator('footer')).toBeHidden();
    await page.goto('/#home');
    await expect(page).toHaveTitle(title);
  }
});
