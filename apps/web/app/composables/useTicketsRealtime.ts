import { onMounted, onUnmounted } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';

import { REALTIME_EVENTS, type CommentAddedEvent, type TicketChangedEvent } from '@service-desk/shared';
import { queryKeys } from '~/utils/query-keys';
import { onRealtimeEvent } from '~/utils/socket';

/**
 * Bridges socket events to the vue-query cache: any ticket mutation the
 * server broadcasts invalidates the list and dashboard, and keeps the open
 * ticket's detail in sync when its id matches.
 */
export function useTicketsRealtime(getCurrentTicketId?: () => number | null): void {
  const queryClient = useQueryClient();
  const handlers: Array<() => void> = [];

  const invalidateCollections = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.ticketsRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };

  const onTicketChanged = (event: TicketChangedEvent): void => {
    invalidateCollections();
    const currentId = getCurrentTicketId?.();
    if (currentId !== null && currentId !== undefined && event.ticket.id === currentId) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(currentId) });
    }
  };

  const onComment = (event: CommentAddedEvent): void => {
    const currentId = getCurrentTicketId?.();
    if (currentId !== null && currentId !== undefined && event.ticketId === currentId) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(currentId) });
    }
  };

  onMounted(() => {
    handlers.push(onRealtimeEvent<TicketChangedEvent>(REALTIME_EVENTS.ticketCreated, onTicketChanged));
    handlers.push(onRealtimeEvent<TicketChangedEvent>(REALTIME_EVENTS.ticketUpdated, onTicketChanged));
    handlers.push(onRealtimeEvent<TicketChangedEvent>(REALTIME_EVENTS.slaBreached, onTicketChanged));
    handlers.push(onRealtimeEvent<CommentAddedEvent>(REALTIME_EVENTS.commentAdded, onComment));
  });

  onUnmounted(() => {
    while (handlers.length > 0) {
      handlers.pop()?.();
    }
  });
}
