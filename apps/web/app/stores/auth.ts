import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import type { Role, UserDto } from '@service-desk/shared';
import { authApi, refreshSession, type AuthSessionResponse } from '~/utils/api';
import { clearAccessToken, readAccessToken, writeAccessToken } from '~/utils/token';

/** Session state: the access token, the profile it maps to, and role helpers for the UI. */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserDto | null>(null);
  const accessToken = ref<string | null>(readAccessToken());
  const restored = ref(false);

  const isAuthenticated = computed(() => user.value !== null && accessToken.value !== null);
  const isStaff = computed(() => user.value?.role === 'agent' || user.value?.role === 'admin');
  const isAdmin = computed(() => user.value?.role === 'admin');

  function applySession(session: AuthSessionResponse): void {
    accessToken.value = session.accessToken;
    writeAccessToken(session.accessToken);
    user.value = session.user;
    restored.value = true;
  }

  function clear(): void {
    accessToken.value = null;
    user.value = null;
    clearAccessToken();
  }

  async function login(email: string, password: string): Promise<void> {
    applySession(await authApi.login(email, password));
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout();
    } finally {
      clear();
    }
  }

  /** Restores the session once: from a stored token, otherwise from the refresh cookie. */
  async function ensureSession(): Promise<void> {
    if (restored.value) return;
    restored.value = true;
    if (accessToken.value) {
      try {
        user.value = await authApi.me();
        return;
      } catch {
        clearAccessToken();
        accessToken.value = null;
      }
    }
    const session = await refreshSession();
    if (session) applySession(session);
  }

  function hasRole(...roles: Role[]): boolean {
    return user.value !== null && roles.includes(user.value.role);
  }

  return {
    user,
    accessToken,
    isAuthenticated,
    isStaff,
    isAdmin,
    login,
    logout,
    ensureSession,
    hasRole,
  };
});
