import { useAuthStore } from '~/stores/auth';

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore();
  await auth.ensureSession();

  if (to.path === '/login') {
    return auth.isAuthenticated ? navigateTo('/tickets') : undefined;
  }
  if (!auth.isAuthenticated) {
    return navigateTo('/login');
  }
  return undefined;
});
