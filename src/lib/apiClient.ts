import { getNomadUrl, getConsulUrl } from './settings';

export async function fetchBackend(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  // Inject headers globally so the backend proxy knows where to route
  headers.set('x-nomad-url', getNomadUrl());
  headers.set('x-consul-url', getConsulUrl());
  
  const response = await fetch(url, { ...options, headers });
  
  // If backend returns 204 or no content, handle it properly without parsing JSON
  if (response.status === 204) {
    return null;
  }
  
  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`API error ${response.status}: ${errorBody}`);
  }
  
  return response.json();
}
