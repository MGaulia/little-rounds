// Regenerate the checked-in home screen PNGs with node scripts/export-icons.cjs
// after changing mark.svg. The normal Python build needs no browser.
const { chromium } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const assets = path.join(__dirname, '..', 'src', 'assets');
const mark = readFileSync(path.join(assets, 'mark.svg'), 'utf8');
const icons = [
  ['apple-touch-icon.png', 180, 144],
  ['icon-192.png', 192, 154],
  ['icon-512.png', 512, 410],
  // Keep the entire mark inside Android's central 80% diameter safe circle.
  ['icon-maskable-512.png', 512, 336],
];

async function exportIcons() {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const page = await browser.newPage();
    for (const [name, size, width] of icons) {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<!doctype html><style>
        body { background: #fffcff; margin: 0; height: 100vh; display: grid; place-items: center }
        svg { width: ${width}px }
      </style>${mark}`);
      await page.screenshot({ path: path.join(assets, name) });
    }
  } finally {
    await browser.close();
  }
}

exportIcons().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
