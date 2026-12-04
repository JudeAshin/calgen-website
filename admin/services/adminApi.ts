import { adminAuthService } from '@/admin/services/auth-service';

// Single source of truth for the backend URL. Set NEXT_PUBLIC_API_URL in
// .env.local (e.g. http://localhost:3001) to point the panel at another server.
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://api.caligen.tech'
).replace(/\/+$/, '');
const ADMIN_API_URL = `${API_URL}/admin`;

export interface AdminApiOptions {
  auth?: boolean;
  headers?: Record<string, string>;
  body?: unknown;
  /** 'text' returns the raw body (CSV exports); default parses JSON. */
  responseType?: 'json' | 'text' | 'blob';
}

export interface AdminApiError {
  message: string;
  status: number;
}

async function handleUnauthorized(): Promise<void> {
  adminAuthService.clearSession();
  if (typeof window !== 'undefined') {
    window.location.assign('/admin/login');
  }
}

export async function adminApi<T = unknown>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  options: AdminApiOptions = {},
): Promise<T> {
  return apiRequest<T>(`/admin${path}`, method, options);
}

/** Shared request helper. `path` is relative to the API root, e.g. `/reports`. */
export async function apiRequest<T = unknown>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  options: AdminApiOptions = {},
): Promise<T> {
  const { auth = true, headers = {}, body, responseType = 'json' } = options;

  const isFormData = body instanceof FormData;
  const requestHeaders: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  };

  if (auth) {
    const token = adminAuthService.getToken();
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = `${API_URL}${path}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw { message: 'Network error. Please check your connection.', status: 0 } as AdminApiError;
  }

  if (res.status === 401) {
    await handleUnauthorized();
    throw { message: 'Session expired. Please sign in again.', status: 401 } as AdminApiError;
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.message) {
        message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
      }
    } catch {
      /* response had no JSON body */
    }
    throw { message, status: res.status } as AdminApiError;
  }

  if (responseType === 'text') {
    return (await res.text()) as unknown as T;
  }
  if (responseType === 'blob') {
    return (await res.blob()) as unknown as T;
  }

  try {
    return (await res.json()) as T;
  } catch {
    return undefined as unknown as T;
  }
}

export { ADMIN_API_URL };
