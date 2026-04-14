/**
 * Lightweight fetch wrapper.
 * No longer injects Nomad/Consul URLs into headers — those are now resolved
 * server-side from the per-user settings stored in PostgreSQL.
 */
export async function fetchBackend<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, options);

  if (response.status === 204) return null as T;

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`API error ${response.status}: ${errorBody}`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json() as Promise<T>;
  }
  return response.text() as Promise<T>;
}
