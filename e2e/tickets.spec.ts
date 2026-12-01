import { expect, test } from '@playwright/test';

import { createTicket, login, selectOption } from './helpers';

test('a requester can create a ticket and is taken to its detail page', async ({ page }) => {
  const title = `E2E create ${Date.now()}`;
  await login(page, 'requester');

  await page.getByTestId('new-ticket').click();
  await expect(page).toHaveURL(/\/tickets\/new$/);

  await page.getByTestId('field-title').fill(title);
  await page.getByTestId('field-description').fill('Automated description body for the create flow.');
  await selectOption(page, 'field-priority', 'Низкий');
  await page.getByTestId('submit-ticket').click();

  await expect(page).toHaveURL(/\/tickets\/\d+$/);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByTestId('status-tag-open')).toBeVisible();
});

test('an agent can move an open ticket to in progress', async ({ page, request }) => {
  const ticket = await createTicket(request, 'requester', `Agent status ${Date.now()}`);
  await login(page, 'agent');

  await page.goto(`/tickets/${ticket.id}`);
  await expect(page.getByRole('heading', { name: ticket.title })).toBeVisible();

  await selectOption(page, 'status-select', 'В работе');
  await expect(page.getByTestId('status-tag-in_progress')).toBeVisible();
});
