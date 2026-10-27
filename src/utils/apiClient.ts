/**
 * Viora+Music Production API Client
 * 
 * Provides robust URL resolution, CORS compatibility, and error handling
 * whether running in AI Studio Preview, full-stack Express production,
 * or decoupled static frontend + API backend deployment.
 */

// If deployed as a decoupled frontend (e.g. on Vercel, Netlify, or Cloudflare Pages)
// and the backend is hosted on Cloud Run, Render, or Railway, the user can set
// VITE_API_BASE_URL to point to their backend server.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!API_BASE_URL) {
    return cleanPath;
  }
  return `${API_BASE_URL}${cleanPath}`;
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const targetUrl = getApiUrl(path);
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
    console.warn(`[Viora API Client] Network failure fetching ${targetUrl}:`, err?.message || err);
    throw err;
  }
}
