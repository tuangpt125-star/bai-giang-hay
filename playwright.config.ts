import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:4371';
const base = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = base ? '/' + base : '';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: 'line',
  use: {
    baseURL: origin,
    browserName: 'chromium',
    reducedMotion: 'reduce',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : undefined,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4371',
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
    url: origin + prefix + '/phong-thi-nghiem/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    { name: 'projector-4x3', use: { viewport: { width: 1024, height: 768 } } },
    { name: 'narrow-mobile', use: { viewport: { width: 320, height: 740 } } },
  ],
});
