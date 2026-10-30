/**
 * Viora+Music Production API Client
 * 
 * Provides robust URL resolution, CORS compatibility, safe diagnostics, and error handling
 * whether running in AI Studio Preview, full-stack Express production,
 * or Vercel serverless deployment.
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

  // When hosted on the same Vercel domain or running in browser preview,
  // relative endpoints (/api/...) prevent unnecessary cross-origin latency, CORS preflights, and SSL errors
  if (typeof window !== 'undefined') {
    if (!CONFIGURED_BASE_URL) {
      return cleanPath;
    }
    try {
      const configuredHost = new URL(CONFIGURED_BASE_URL).host;
      if (
        window.location.host === configuredHost ||
        window.location.hostname.endsWith('vercel.app') ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1'
      ) {
        return cleanPath;
      }
    } catch {
      // ignore
    }
  }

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
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    const res = await fetch(targetUrl, {
      ...options,
      headers: mergedHeaders,
    });

    // Safe Diagnostic Logging (Requirement 6: records failing route and status without logging secrets or credentials)
    if (!res.ok) {
      const errorCategory = res.status === 404 ? 'ROUTE_NOT_FOUND' : res.status >= 500 ? 'SERVER_ERROR' : 'CLIENT_REQUEST_ERROR';
      console.warn(`[Viora Client Diagnostic] ${options.method || 'GET'} ${cleanPath} -> HTTP ${res.status} [Category: ${errorCategory}]`);
    }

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
        if (!fallbackRes.ok) {
          console.warn(`[Viora Client Diagnostic] Fallback ${cleanPath} returned HTTP ${fallbackRes.status}`);
        }
        return fallbackRes;
      } catch {
        // Fallback also failed, proceed with logging original error
      }
    }

    console.warn(`[Viora Client Diagnostic] Network failure fetching ${cleanPath} [Category: NETWORK_ERROR]: ${err?.message || 'Connection refused'}`);
    throw err;
  }
}
