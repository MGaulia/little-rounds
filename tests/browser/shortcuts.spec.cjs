const { test, expect } = require('@playwright/test');

test('Public pages share one home screen shortcut to the game', async ({ page, request }) => {
  const manifestURL = '/manifest.webmanifest';
  for (const path of ['/', '/how-to-play/', '/about/', '/examples/']) {
    await page.goto(path);
    await expect(page.locator('head link[rel="manifest"]')).toHaveAttribute('href', manifestURL);
    await expect(page.locator('head meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Little Rounds');
    const apple = page.locator('head link[rel="apple-touch-icon"]');
    await expect(apple).toHaveAttribute('href', '/apple-touch-icon.png');
    await expect(apple).toHaveAttribute('sizes', '180x180');
  }

  const response = await request.get(manifestURL);
  expect(response.ok()).toBe(true);
  const app = await response.json();
  expect(app).toMatchObject({
    id: '/', start_url: '/', scope: '/', display: 'standalone',
    name: 'Little Rounds', short_name: 'Little Rounds', background_color: '#fffcff',
  });
  expect(app.theme_color).toBe(await page.locator('head meta[name="theme-color"]').getAttribute('content'));
  await page.goto(app.start_url);
  await expect(page.locator('.st-launch')).toBeVisible();

  const icons = app.icons.map(icon => ({ purpose: 'any', ...icon }));
  for (const [sizes, purpose] of [['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']]) {
    expect(icons).toContainEqual(expect.objectContaining({ sizes, purpose, type: 'image/png' }));
  }
  // Check the actual pixels, including the part Android launchers can crop.
  icons.push({ src: '/apple-touch-icon.png', sizes: '180x180' });
  for (const icon of icons) {
    expect(icon.src).toMatch(/^\/[^/]+\.png$/);
    const result = await page.evaluate(async ({ src, purpose }) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      const size = canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, size, canvas.height).data;
      let hasMark = false;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] !== 255) return 'transparent pixel';
        if (pixels[i] === 255 && pixels[i + 1] === 252 && pixels[i + 2] === 255) continue;
        hasMark = true;
        const x = (i / 4) % size + 0.5;
        const y = Math.floor(i / 4 / size) + 0.5;
        if (purpose === 'maskable' && Math.hypot(x - size / 2, y - size / 2) > size * 0.4) return 'cropped mark';
      }
      return hasMark ? size + 'x' + canvas.height : 'empty icon';
    }, icon);
    expect(result, icon.src).toBe(icon.sizes);
  }
});
