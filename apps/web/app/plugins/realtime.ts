import { useAuthStore } from '~/stores/auth';
import { connectRealtime, disconnectRealtime } from '~/utils/socket';

export default defineNuxtPlugin(() => {
  const auth = useAuthStore();
  const origin = new URL(useRuntimeConfig().public.apiBase).origin;

  watch(
    () => (auth.isAuthenticated ? auth.accessToken : null),
    (token) => {
      if (token) connectRealtime(origin, token);
      else disconnectRealtime();
    },
    { immediate: true },
  );
});
