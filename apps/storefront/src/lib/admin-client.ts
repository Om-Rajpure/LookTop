'use client';

export function getAdminCsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('looktop_admin_csrf='));
  if (!match) return '';
  return decodeURIComponent(match.slice('looktop_admin_csrf='.length));
}

export async function adminFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getAdminCsrfToken();
    if (csrf) {
      headers.set('x-looktop-csrf', csrf);
    }
  }
  return fetch(url, {
    ...init,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  });
}
