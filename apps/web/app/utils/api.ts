import type {
  CommentDto,
  DashboardDto,
  PaginatedDto,
  TicketCreateInput,
  TicketDetailDto,
  TicketDto,
  TicketUpdateInput,
  CategoryDto,
  CategoryInput,
} from '@service-desk/shared';
import type { components as ApiSchema } from '~~/types/api-schema';

/** Response of /auth/login, /auth/register and /auth/refresh, straight from the generated schema. */
export type AuthSessionResponse = ApiSchema['schemas']['AuthSessionDto'];

/** Query accepted by GET /tickets; mirrors the api `ListTicketsDto`. */
export interface TicketListParams {
  page: number;
  pageSize: number;
  status?: string;
  priority?: string;
  categoryId?: number;
  assigneeId?: number;
  mine?: boolean;
  search?: string;
  sortBy: 'createdAt' | 'updatedAt' | 'slaDueAt';
  order: 'asc' | 'desc';
}

interface ApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

/** Normalised transport error carrying a user-readable message. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function errorFrom(status: number, body: ApiErrorBody | undefined, fallback: string): ApiError {
  const raw = body?.message;
  const first = Array.isArray(raw) ? raw[0] : raw;
  const message = first ?? body?.error ?? fallback;
  return new ApiError(message, status);
}

function currentApiBase(): string {
  return useRuntimeConfig().public.apiBase.replace(/\/$/, '');
}

/** Fetch wrapper that attaches the bearer token and unwraps Nest error bodies. */
export async function apiFetch<T>(path: string, options?: Record<string, unknown>): Promise<T> {
  const token = readAccessToken();
  try {
    return await $fetch<T>(path, {
      baseURL: currentApiBase(),
      credentials: 'include',
      headers: token ? { authorization: `Bearer ${token}` } : undefined,
      onResponseError({ response }) {
        const body = response._data as ApiErrorBody | undefined;
        throw errorFrom(response.status, body, response.statusText);
      },
      ...options,
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const fetchError = error as { status?: number; response?: { status?: number }; data?: ApiErrorBody; message?: string };
    const status = fetchError.status ?? fetchError.response?.status ?? 0;
    throw errorFrom(status, fetchError.data, fetchError.message ?? 'Network error');
  }
}

/** Exchanges the httpOnly refresh cookie for a new access token, or null when absent. */
export async function refreshSession(): Promise<AuthSessionResponse | null> {
  try {
    return await apiFetch<AuthSessionResponse>('/auth/refresh', { method: 'POST' });
  } catch {
    return null;
  }
}

export const authApi = {
  login(email: string, password: string): Promise<AuthSessionResponse> {
    return apiFetch<AuthSessionResponse>('/auth/login', { method: 'POST', body: { email, password } });
  },
  me(): Promise<AuthSessionResponse['user']> {
    return apiFetch<AuthSessionResponse['user']>('/auth/me');
  },
  logout(): Promise<void> {
    return apiFetch<void>('/auth/logout', { method: 'POST' });
  },
};

export const ticketsApi = {
  list(params: TicketListParams): Promise<PaginatedDto<TicketDto>> {
    return apiFetch<PaginatedDto<TicketDto>>('/tickets', { query: cleanParams(params) });
  },
  detail(id: number): Promise<TicketDetailDto> {
    return apiFetch<TicketDetailDto>(`/tickets/${id}`);
  },
  create(input: TicketCreateInput): Promise<TicketDto> {
    return apiFetch<TicketDto>('/tickets', { method: 'POST', body: input });
  },
  update(id: number, input: TicketUpdateInput): Promise<TicketDto> {
    return apiFetch<TicketDto>(`/tickets/${id}`, { method: 'PATCH', body: input });
  },
  comment(id: number, body: string): Promise<CommentDto> {
    return apiFetch<CommentDto>(`/tickets/${id}/comments`, { method: 'POST', body: { body } });
  },
};

export const metricsApi = {
  dashboard(): Promise<DashboardDto> {
    return apiFetch<DashboardDto>('/metrics/dashboard');
  },
};

export const categoriesApi = {
  list(): Promise<CategoryDto[]> {
    return apiFetch<CategoryDto[]>('/categories');
  },
  create(input: CategoryInput): Promise<CategoryDto> {
    return apiFetch<CategoryDto>('/categories', { method: 'POST', body: input });
  },
  remove(id: number): Promise<void> {
    return apiFetch<void>(`/categories/${id}`, { method: 'DELETE' });
  },
};

export const usersApi = {
  listAgents(): Promise<AuthSessionResponse['user'][]> {
    return apiFetch<AuthSessionResponse['user'][]>('/users/agents');
  },
};

function cleanParams(params: TicketListParams): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== null),
  );
}
