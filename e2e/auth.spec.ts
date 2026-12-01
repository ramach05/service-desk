import { expect, test } from '@playwright/test';

import { login } from './helpers';

test('unauthenticated visitors are sent to the login screen', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByTestId('login-form')).toBeVisible();
});

test('a requester can sign in and sees the tickets list', async ({ page }) => {
  await login(page, 'requester');
  await expect(page).toHaveURL(/\/tickets$/);
  await expect(page.getByTestId('tickets-table-body')).toBeVisible();
  await expect(page.getByTestId('user-menu')).toContainText('Eve Requester');
});
