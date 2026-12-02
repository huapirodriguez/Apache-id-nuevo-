const RUNTIME_API_BASE_STORAGE_KEY = 'secondbit_api_base_url';

function normalizeBaseUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return trimmed.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

/**
 * Resolves the remote backend base URL when running inside Capacitor Android
 * (or any decoupled static bundle). Returns empty string on Web/PWA so
 * relative `/api/...` routes hit the same-origin Express server.
 */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const stored = normalizeBaseUrl(window.localStorage.getItem(RUNTIME_API_BASE_STORAGE_KEY));
      if (stored) return stored;
    } catch {
      // Ignore storage access errors
    }
  }

  const envUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL as string | undefined);
  if (envUrl) return envUrl;

  return '';
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}
