import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test, type BrowserContextOptions } from '@playwright/test';

import { API_BASE, ACCOUNTS, login } from './helpers';

const CAPTURE = process.env.CAPTURE_SHOTS === '1';
const OUT_DIR = resolve(process.cwd(), 'docs/screenshots');
const VIEWPORT: BrowserContextOptions['viewport'] = { width: 1440, height: 900 };

test.describe.configure({ mode: 'serial' });
test.skip(!CAPTURE, 'screenshots run only when CAPTURE_SHOTS=1');

test('capture product screenshots', async ({ browser, request }) => {
  mkdirSync(OUT_DIR, { recursive: true });

  const loginCtx = await browser.newContext({ viewport: VIEWPORT, locale: 'ru-RU' });
  const loginPage = await loginCtx.newPage();
  await loginPage.goto('/login');
  await loginPage.getByTestId('login-email').fill(ACCOUNTS.requester.email);
  await loginPage.getByTestId('login-password').fill(ACCOUNTS.requester.password);
  await loginPage.waitForTimeout(300);
  await loginPage.screenshot({ path: `${OUT_DIR}/login.png`, fullPage: true });
  await loginCtx.close();

  const listCtx = await browser.newContext({ viewport: VIEWPORT, locale: 'ru-RU' });
  const listPage = await listCtx.newPage();
  await login(listPage, 'requester');
  await expect(listPage.getByTestId('tickets-table-body')).toBeVisible();
  await listPage.waitForTimeout(400);
  await listPage.screenshot({ path: `${OUT_DIR}/tickets.png`, fullPage: false });

  const loginRes = await request.post(`${API_BASE}/auth/login`, { data: ACCOUNTS.requester });
  const { accessToken } = (await loginRes.json()) as { accessToken: string };
  const listRes = await request.get(`${API_BASE}/tickets?page=1&pageSize=1`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  const first = (await listRes.json()) as { items: Array<{ id: number }> };
  await listPage.goto(`/tickets/${first.items[0].id}`);
  await expect(listPage.getByRole('heading', { level: 1 })).toBeVisible();
  await listPage.screenshot({ path: `${OUT_DIR}/ticket.png`, fullPage: false });
  await listCtx.close();

  const dashCtx = await browser.newContext({ viewport: VIEWPORT, locale: 'ru-RU' });
  const dashPage = await dashCtx.newPage();
  await login(dashPage, 'admin');
  await dashPage.goto('/dashboard');
  await expect(dashPage.getByTestId('metric-card').first()).toBeVisible();
  await dashPage.waitForTimeout(400);
  await dashPage.screenshot({ path: `${OUT_DIR}/dashboard.png`, fullPage: false });
  await dashCtx.close();
});
