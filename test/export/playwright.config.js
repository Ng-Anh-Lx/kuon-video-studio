const { defineConfig } = require('@playwright/test');
const path = require('node:path');
const browserChannel = process.env.PLAYWRIGHT_BROWSER_CHANNEL || 'chrome';

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '**/*.spec.js',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    browserName: 'chromium',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    launchOptions: { channel: browserChannel }
  },
  webServer: {
    command: 'node test/export/server.js',
    cwd: path.resolve(__dirname, '../..'),
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000
  }
});
