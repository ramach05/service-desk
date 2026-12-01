import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('~/utils/api', () => ({
  authApi: { login: vi.fn(), me: vi.fn(), logout: vi.fn() },
  refreshSession: vi.fn(),
}));

import { authApi } from '~/utils/api';
import { useAuthStore } from '~/stores/auth';
import type { components as ApiSchema } from '~~/types/api-schema';

type Session = ApiSchema['schemas']['AuthSessionDto'];

function sessionFor(role: Session['user']['role']): Session {
  return { accessToken: 'token', user: { id: 1, email: 'u@example.com', name: 'User', role, createdAt: '' } };
}

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('marks an agent as staff but not admin after login', async () => {
    vi.mocked(authApi.login).mockResolvedValue(sessionFor('agent'));
    const auth = useAuthStore();

    await auth.login('u@example.com', 'secret');

    expect(auth.isAuthenticated).toBe(true);
    expect(auth.isStaff).toBe(true);
    expect(auth.isAdmin).toBe(false);
    expect(localStorage.getItem('sd.accessToken')).toBe('token');
  });

  it('reports admin only for the admin role', async () => {
    vi.mocked(authApi.login).mockResolvedValue(sessionFor('admin'));
    const auth = useAuthStore();

    await auth.login('a@example.com', 'secret');

    expect(auth.isAdmin).toBe(true);
    expect(auth.hasRole('requester', 'admin')).toBe(true);
    expect(auth.hasRole('requester')).toBe(false);
  });

  it('clears the session on logout', async () => {
    vi.mocked(authApi.login).mockResolvedValue(sessionFor('requester'));
    const auth = useAuthStore();
    await auth.login('r@example.com', 'secret');

    await auth.logout();

    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem('sd.accessToken')).toBeNull();
  });
});
