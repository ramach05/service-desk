import { defineStore } from 'pinia';
import { ref } from 'vue';

import { currentRealtimeStatus, onRealtimeStatus, type RealtimeStatus } from '~/utils/socket';

/** Mirrors the shared socket connection state so any header can show live status. */
export const useRealtimeStore = defineStore('realtime', () => {
  const status = ref<RealtimeStatus>(currentRealtimeStatus());
  let unsubscribe: (() => void) | null = null;

  function track(): void {
    unsubscribe ??= onRealtimeStatus((next) => {
      status.value = next;
    });
  }

  function stop(): void {
    unsubscribe?.();
    unsubscribe = null;
  }

  return { status, track, stop };
});
