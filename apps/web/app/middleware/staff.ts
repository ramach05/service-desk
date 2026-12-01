import { useAuthStore } from '~/stores/auth';

export default defineNuxtRouteMiddleware(() => {
  const auth = useAuthStore();
  return auth.isStaff ? undefined : navigateTo('/tickets');
});
