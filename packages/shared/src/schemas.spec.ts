import { describe, expect, it } from 'vitest';

import {
  REALTIME_EVENTS,
  categoryInputSchema,
  registerSchema,
  ticketCreateSchema,
  ticketListQuerySchema,
} from './index.js';

describe('registerSchema', () => {
  it('rejects short passwords and non-emails', () => {
    expect(registerSchema.safeParse({ name: 'Ivan', email: 'x', password: 'short' }).success).toBe(false);
    expect(
      registerSchema.safeParse({ name: 'Ivan', email: 'ivan@example.com', password: 'longenough' }).success,
    ).toBe(true);
  });
});

describe('categoryInputSchema', () => {
  it('bounds the SLA override to positive hours', () => {
    expect(categoryInputSchema.safeParse({ name: 'Network', slaHours: 0 }).success).toBe(false);
    expect(categoryInputSchema.safeParse({ name: 'Network', slaHours: 24 }).success).toBe(true);
  });
});

describe('ticketCreateSchema', () => {
  it('accepts a nullable category', () => {
    const result = ticketCreateSchema.safeParse({
      title: 'VPN is down',
      description: 'Cannot reach the office network since 9:00.',
      priority: 'high',
      categoryId: null,
    });
    expect(result.success).toBe(true);
  });

  it('rejects unknown priorities', () => {
    expect(
      ticketCreateSchema.safeParse({
        title: 'Printer',
        description: 'Floor 3 printer jams.',
        priority: 'critical',
      }).success,
    ).toBe(false);
  });
});

describe('ticketListQuerySchema', () => {
  it('applies defaults for paging and sorting', () => {
    const parsed = ticketListQuerySchema.parse({});
    expect(parsed).toMatchObject({ page: 1, pageSize: 20, sortBy: 'createdAt', order: 'desc' });
  });

  it('coerces numeric query-string values and clamps page size', () => {
    expect(ticketListQuerySchema.parse({ page: '3', pageSize: '50' }).page).toBe(3);
    expect(ticketListQuerySchema.safeParse({ pageSize: '500' }).success).toBe(false);
  });
});

describe('REALTIME_EVENTS', () => {
  it('keeps the socket event names stable', () => {
    expect(REALTIME_EVENTS.ticketCreated).toBe('ticket:created');
    expect(REALTIME_EVENTS.ticketUpdated).toBe('ticket:updated');
    expect(REALTIME_EVENTS.commentAdded).toBe('ticket:commented');
    expect(REALTIME_EVENTS.slaBreached).toBe('ticket:sla-breached');
  });
});
