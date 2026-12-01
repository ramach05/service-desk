import { defineConfig, devices } from '@playwright/test';

const API = {
  DATABASE_URL:
    process.env.DATABASE_URL ?? 'postgresql://servicedesk:servicedesk@127.0.0.1:5432/servicedesk?schema=public',
  REDIS_URL: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
  JWT_ACCESS_SECRET: 'e2e-access-secret-value',
  JWT_REFRESH_SECRET: 'e2e-refresh-secret-value',
  JWT_ACCESS_TTL: '15m',
  JWT_REFRESH_TTL: '7d',
  PORT: '3001',
  CORS_ORIGIN: 'http://127.0.0.1:3000',
  NODE_ENV: 'development',
};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-US',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node apps/api/dist/main.js',
      url: 'http://127.0.0.1:3001/api/health',
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env: API,
    },
    {
      command: 'node apps/web/.output/server/index.mjs',
      url: 'http://127.0.0.1:3000',
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env: {
        PORT: '3000',
        HOST: '127.0.0.1',
        NUXT_PUBLIC_API_BASE: 'http://127.0.0.1:3001/api',
        NODE_ENV: 'production',
      },
    },
  ],
});
