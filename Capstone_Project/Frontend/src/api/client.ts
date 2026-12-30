import axios, { AxiosError } from 'axios';

/**
 * Single HTTP client for the app.
 * The JWT lives in an HttpOnly cookie set by auth-service; the browser attaches it
 * automatically (withCredentials). JavaScript never sees or stores the token.
 */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

let onUnauthorized: (() => void) | null = null;

/** AuthContext registers a handler so an expired session sends the user back to login. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/me')) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

/** Turns any API error into a message suitable for showing to the user. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    // No response, a proxy error, or the dev server's empty 500 when the gateway is not listening.
    const empty = !error.response?.data || (typeof error.response.data === 'string' && !error.response.data.trim());
    if (!error.response || [502, 504].includes(error.response.status) || (error.response.status === 500 && empty)) {
      return 'Cannot reach the server. If you just started the backend, wait 2-3 minutes until start-all.ps1 prints READY, then try again.';
    }
    const data = error.response.data as { message?: string; errors?: Record<string, string> } | undefined;
    if (data?.errors) {
      return Object.entries(data.errors).map(([f, m]) => `${f}: ${m}`).join('; ');
    }
    if (data?.message) return data.message;
    if (error.response.status === 401) return 'Your session has expired. Please log in again.';
    if (error.response.status === 403) return 'You do not have permission to do that.';
    if (error.response.status === 503) return 'A service is temporarily unavailable. Please try again shortly.';
    return `Request failed (${error.response.status})`;
  }
  return 'Unexpected error';
}
