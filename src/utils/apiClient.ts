/**
 * Viora+Music Production API Client
 * 
 * Provides robust URL resolution, CORS compatibility, and error handling
 * whether running in AI Studio Preview, full-stack Express production,
 * or decoupled static frontend + API backend deployment.
 */

export function normalizeApiBaseUrl(rawUrl?: string): string {
  let url = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!url) return '';
  // Prepend https:// if user provides domain without protocol e.g. "vioramusic.vercel.app"
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url;
}

// Configured base URL (e.g. https://vioramusic.vercel.app)
const CONFIGURED_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL || '');

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!CONFIGURED_BASE_URL) {
    return cleanPath;
  }
  return `${CONFIGURED_BASE_URL}${cleanPath}`;
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const targetUrl = getApiUrl(cleanPath);
  const defaultHeaders: Record<string, string> = {
    'Accept': 'application/json',
  };

  if (options.body && typeof options.body === 'string') {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  const mergedHeaders = {
    ...defaultHeaders,
    ...(options.headers as Record<string, string> || {}),
  };

  try {
    const res = await fetch(targetUrl, {
      ...options,
      headers: mergedHeaders,
    });
    return res;
  } catch (err: any) {
    // If a cross-origin configured URL failed and we are not already on the same origin,
    // attempt local relative path fallback so preview remains fully functional
    if (CONFIGURED_BASE_URL && targetUrl !== cleanPath) {
      try {
        const fallbackRes = await fetch(cleanPath, {
          ...options,
          headers: mergedHeaders,
        });
        return fallbackRes;
      } catch {
        // Fallback also failed, throw original error
      }
    }
    console.warn(`[Viora API Client] Network failure fetching ${targetUrl}:`, err?.message || err);
    throw err;
  }
}
