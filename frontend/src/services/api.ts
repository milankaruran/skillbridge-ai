import { handleOfflineRequest } from './mobileOfflineApi';

const DEFAULT_API_BASE = import.meta.env.VITE_API_URL || '/api';

export function isCapacitorNative(): boolean {
  const cap = (window as any)?.Capacitor;
  return Boolean(cap?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
}

export function getApiBaseUrl(): string {
  const override = localStorage.getItem('sb_api_url');
  if (override && override.trim()) {
    return override.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}

export function setApiBaseUrl(url: string) {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned && cleaned !== '/api') {
    localStorage.setItem('sb_api_url', cleaned);
  } else {
    localStorage.removeItem('sb_api_url');
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem('sb_token');
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('sb_token', token);
  } else {
    localStorage.removeItem('sb_token');
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const normalizedPath = path.startsWith('/api') ? path.slice(4) : path;
  const apiBase = getApiBaseUrl();
  const hasCustomRemoteApi = Boolean(localStorage.getItem('sb_api_url') || import.meta.env.VITE_API_URL);

  // In standalone Android APK without a remote backend URL configured, use the on-device persistent engine
  if ((isCapacitorNative() && !hasCustomRemoteApi) || token?.startsWith('offline:')) {
    return handleOfflineRequest<T>(normalizedPath, options);
  }

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBase}${normalizedPath}`, {
      ...options,
      headers,
    });
  } catch {
    if (isCapacitorNative()) {
      return handleOfflineRequest<T>(normalizedPath, options);
    }
    throw new Error(
      'Unable to connect to the SkillBridge AI backend server. Check that the backend is running or update the Server URL below.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    // Capacitor WebView serves index.html (text/html) for unknown local routes like /api/*
    if (contentType.includes('text/html')) {
      return handleOfflineRequest<T>(normalizedPath, options);
    }
    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }
    return undefined as T;
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const err = await response.json();
      if (err?.detail) {
        message = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
      }
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}
