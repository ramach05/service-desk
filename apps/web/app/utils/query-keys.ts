import type { TicketListParams } from './api';

/** Centralised vue-query cache keys so realtime invalidation stays in sync with reads. */
export const queryKeys = {
  tickets: (params: TicketListParams) => ['tickets', params] as const,
  ticketsRoot: ['tickets'] as const,
  ticket: (id: number) => ['ticket', id] as const,
  dashboard: ['dashboard'] as const,
  categories: ['categories'] as const,
  agents: ['agents'] as const,
};
