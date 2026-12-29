// Read-only production smoke test. Use a fresh mobile browser, never real player data.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { appendFileSync } = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('@playwright/test');

const home = 'https://playlittlerounds.com/';
const articles = [home + 'how-to-play/', home + 'about/', home + 'examples/'];
const sitemap = home + 'sitemap.xml';

function checkResponse(response, url, type) {
  assert.equal(response.url(), url, `Unexpected redirect for ${url}`);
  assert.equal(response.status(), 200, `${url} returned HTTP ${response.status()}`);
  assert.match(response.headers()['content-type'] || '', type, `Wrong content type for ${url}`);
}

async function inspect(page) {
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(`Unhandled error: ${error.message}`));
  page.on('requestfailed', request => {
    const message = request.failure()?.errorText;
    // Moving to the next page can cancel an optional image request.
    if (request.url().startsWith(home) && message !== 'net::ERR_ABORTED') {
      errors.push(`${message} for ${new URL(request.url()).pathname}`);
    }
  });
  page.on('response', response => {
    if (response.url().startsWith(home) && response.status() >= 400) {
      errors.push(`HTTP ${response.status()} for ${new URL(response.url()).pathname}`);
    }
  });

  // Observe the first navigation only. The first click ends LCP measurement.
  await page.addInitScript(() => {
    new PerformanceObserver(list => {
      window.monitorLcp = list.getEntries().at(-1).startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  checkResponse(await page.goto(home), home, /^text\/html\b/);
  const daily = page.locator('main a[href="#daily"]');
  await daily.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const cover = page.locator('main img.player');
  await cover.waitFor();
  assert.match(await cover.getAttribute('src'), /^\/?covers\/[0-9a-f]{12}\.webp$/);
  await cover.evaluate(image => image.decode());
  const { questionFile, questionIds } = await page.evaluate(() => {
    const catalog = JSON.parse(document.querySelector('#case-data').textContent);
    return { questionFile: catalog.questionFile, questionIds: catalog.questionIds };
  });
  assert.match(questionFile, /^clinic-questions\.[a-f0-9]{12}\.json$/);
  const started = performance.now();
  await daily.click();
  await page.locator('#current-clue').waitFor();
  await page.locator('#answer-field').waitFor();
  const dailyMs = performance.now() - started;
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      ttfb: nav.responseStart, load: nav.loadEventEnd, bytes: nav.encodedBodySize,
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      lcp: window.monitorLcp
    };
  });

  await page.goto(home + '#home');
  await page.locator('#menu-toggle').click();
  const clinic = page.locator('#site-menu a[href="#questions"]');
  await clinic.waitFor();
  const clinicStart = performance.now();
  const [response] = await Promise.all([
    page.waitForResponse(home + questionFile),
    clinic.click()
  ]);
  checkResponse(response, home + questionFile, /^application\/json\b/);
  await page.locator('#clinic-prompt').waitFor();
  await page.locator('.clinic-choice').nth(2).waitFor();
  const clinicMs = performance.now() - clinicStart;

  // The filename carries the first 12 hex digits of the uncompressed JSON's SHA-256.
  const body = await response.body();
  const digest = createHash('sha256').update(body).digest('hex').slice(0, 12);
  assert.equal(questionFile, `clinic-questions.${digest}.json`, 'Catalog hash differs from homepage');
  const questions = JSON.parse(body.toString('utf8'));
  assert.ok(questions.length, 'Empty question catalog');
  assert.deepEqual(questions.map(q => q.id), questionIds, 'Catalog IDs differ from homepage');

  for (const url of articles) {
    checkResponse(await page.goto(url), url, /^text\/html\b/);
    await page.locator('main h1').waitFor();
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), url);
  }
  const xml = await page.goto(sitemap);
  checkResponse(xml, sitemap, /^(application|text)\/xml\b/);
  const urls = await page.evaluate(text => {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror') || doc.documentElement.namespaceURI !== 'http://www.sitemaps.org/schemas/sitemap/0.9') return [];
    return Array.from(doc.querySelectorAll('urlset > url > loc'), loc => loc.textContent.trim());
  }, await xml.text());
  for (const url of [home, ...articles]) assert.ok(urls.includes(url), `Sitemap missing ${url}`);
  assert.equal(errors.length, 0, errors.join('\n'));
  return { ...metrics, dailyMs, clinicMs };
}

function report(message) {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n');
}

async function main() {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const m = await inspect(page);
      const time = n => Number.isFinite(n) ? Math.round(n) + ' ms' : 'Unavailable';
      report(`## Live game passed on attempt ${attempt}

Homepage, Daily, Clinic Q&A, catalog, public articles and sitemap checked.

| Synthetic mobile sample | Result |
| --- | ---: |
| Homepage time to first byte | ${time(m.ttfb)} |
| First contentful paint | ${time(m.fcp)} |
| Largest contentful paint | ${time(m.lcp)} |
| Homepage load | ${time(m.load)} |
| Homepage HTML over the network | ${Math.round(m.bytes / 1024)} KiB |
| Daily click to guess field | ${time(m.dailyMs)} |
| Clinic click to three choices | ${time(m.clinicMs)} |

One fresh Chromium session at 390 × 844. No throttling or timing thresholds.`);
      return;
    } catch (error) {
      if (attempt === 2) {
        report('## Live game failed twice\n\nCheck the browser step log for the failing page or resource.');
        throw error;
      }
      console.warn('First check failed. Retrying in 20 seconds.', error.message);
    } finally {
      await browser.close();
    }
    await delay(20000);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
