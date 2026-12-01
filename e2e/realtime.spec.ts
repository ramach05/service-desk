import { expect, test } from '@playwright/test';

import { createTicket, login, selectOption } from './helpers';

test('an agent status change reaches the requester list without a reload', async ({ browser, request }) => {
  const title = `Realtime probe ${Date.now()}`;
  const ticket = await createTicket(request, 'requester', title);

  const requester = await browser.newContext();
  const requesterPage = await requester.newPage();
  await login(requesterPage, 'requester');
  await requesterPage.getByTestId('search').fill(title);

  const row = requesterPage.getByTestId('tickets-table-body').locator('tr', { hasText: title });
  await expect(row.getByTestId('status-tag-open')).toBeVisible();

  const agent = await browser.newContext();
  const agentPage = await agent.newPage();
  await login(agentPage, 'agent');
  await agentPage.goto(`/tickets/${ticket.id}`);
  await selectOption(agentPage, 'status-select', 'В работе');
  await expect(agentPage.getByTestId('status-tag-in_progress')).toBeVisible();

  // The requester page is never reloaded: only the websocket can update this row.
  await expect(row.getByTestId('status-tag-in_progress')).toBeVisible({ timeout: 10_000 });

  await agent.close();
  await requester.close();
});
