import { useAuthStore } from '~/stores/auth';

export default defineNuxtRouteMiddleware(() => {
  const auth = useAuthStore();
  return auth.isAdmin ? undefined : navigateTo('/tickets');
});
