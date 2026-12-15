const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

// Playwright Test Agents start from this single-test file in a fresh browser.
test('Home offers a daily round and uses the approved Soft Blocks colors', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
  await page.goto('/');
  await expect(page.locator('.st-launch')).toHaveAttribute('href', '#daily');

  const design = readFileSync('DESIGN.md', 'utf8');
  const colors = design.split(/^colors:$/m)[1].split(/^\w+:/m)[0];
  const expected = Object.fromEntries(Array.from(
    colors.matchAll(/^  ([\w-]+): "(#[\da-f]{6})"$/gmi), ([, name, hex]) => [name, hex]));
  expect(Object.keys(expected)).toHaveLength(28);
  const rendered = await page.evaluate(names => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(names.map(name => [name, style.getPropertyValue('--' + name).trim()]));
  }, Object.keys(expected));
  expect(rendered).toEqual(expected);
});
