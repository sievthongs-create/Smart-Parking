/**
 * Smart Parking Cambodia - API Endpoint Configuration
 * 
 * Resolves API URLs across deployment environments:
 * 1. Same-origin Netlify deployment (relative '/api/...' rewritten to Netlify Functions via netlify.toml)
 * 2. Local development server (relative '/api/...' handled by Vite/server.ts proxy on port 3000)
 * 3. Separate remote backend (VITE_API_URL or VITE_API_BASE_URL, e.g. https://api.smartparking.kh)
 */

export function getApiBaseUrl(): string {
  const envUrl = (
    (typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL)) ||
    ''
  ).trim();

  return envUrl.replace(/\/$/, '');
}

export function getApiUrl(path: string): string {
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}
