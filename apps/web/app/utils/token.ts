const ACCESS_TOKEN_KEY = 'sd.accessToken';

function storage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

/** Reads the persisted access token; returns null when running without a DOM. */
export function readAccessToken(): string | null {
  return storage()?.getItem(ACCESS_TOKEN_KEY) ?? null;
}

export function writeAccessToken(token: string): void {
  storage()?.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  storage()?.removeItem(ACCESS_TOKEN_KEY);
}
