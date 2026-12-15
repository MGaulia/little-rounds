const { defineConfig } = require('@playwright/test');

const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

module.exports = defineConfig({
  testDir: './tests/browser',
  forbidOnly: true,
  workers: 2,
  reporter: 'list',
  webServer: {
    command: 'python3 scripts/build.py --hosted --output dist/index.html && ' +
      `python3 -m http.server ${port} --bind 127.0.0.1 --directory dist`,
    url: baseURL,
    stderr: 'ignore',
  },
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    timezoneId: 'America/Los_Angeles',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'compact', use: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true } },
    { name: 'short', use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
