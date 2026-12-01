import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const API_BASE = 'http://127.0.0.1:3001/api';

export const ACCOUNTS = {
  requester: { email: 'eve@example.com', password: 'Passw0rd!' },
  agent: { email: 'bob@servicedesk.local', password: 'Passw0rd!' },
  admin: { email: 'admin@servicedesk.local', password: 'Passw0rd!' },
} as const;

export type AccountName = keyof typeof ACCOUNTS;

export interface CreatedTicket {
  id: number;
  title: string;
}

export async function login(page: Page, account: AccountName): Promise<void> {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(ACCOUNTS[account].email);
  await page.getByTestId('login-password').fill(ACCOUNTS[account].password);
  await page.getByTestId('login-submit').click();
  await page.waitForURL('**/tickets');
}

/** Posts a ticket through the api so specs have a deterministic fixture. */
export async function createTicket(
  request: APIRequestContext,
  account: AccountName,
  title: string,
  priority: 'low' | 'medium' | 'high' | 'urgent' = 'low',
): Promise<CreatedTicket> {
  const loginRes = await request.post(`${API_BASE}/auth/login`, { data: ACCOUNTS[account] });
  expect(loginRes.ok()).toBeTruthy();
  const { accessToken } = (await loginRes.json()) as { accessToken: string };
  const res = await request.post(`${API_BASE}/tickets`, {
    data: { title, description: 'Created by the end-to-end suite for assertions.', priority },
    headers: { authorization: `Bearer ${accessToken}` },
  });
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { id: number; title: string };
  return { id: body.id, title: body.title };
}

export async function loginViaApi(request: APIRequestContext, account: AccountName): Promise<string> {
  const res = await request.post(`${API_BASE}/auth/login`, { data: ACCOUNTS[account] });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { accessToken: string }).accessToken;
}

/** Opens a PrimeVue Select by test id and picks the option whose label matches. */
export async function selectOption(page: Page, testId: string, optionLabel: string): Promise<void> {
  await page.getByTestId(testId).click();
  await page.locator('.p-select-option', { hasText: optionLabel }).first().click();
}
