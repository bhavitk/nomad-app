import { NextRequest, NextResponse } from 'next/server';
import { getUserSettings, UserSettings } from './serverSettings';
import {
  getUserEffectivePermissions,
  canPerformAction,
  Action,
} from './permissions';
import { AuthError } from './auth';

/** Extract user ID injected by middleware */
export function getUserIdFromRequest(request: NextRequest): string | null {
  return request.headers.get('x-user-id');
}

/**
 * Get Nomad + Consul settings for the authenticated user.
 * Throws AuthError 401 if userId is missing.
 */
export async function getSettingsForRequest(
  request: NextRequest,
): Promise<UserSettings> {
  const userId = getUserIdFromRequest(request);
  if (!userId) throw new AuthError(401, 'Not authenticated');
  return getUserSettings(userId);
}

/**
 * Check that the authenticated user can perform an action.
 * Throws AuthError 403 if not permitted.
 */
export async function enforcePermission(
  request: NextRequest,
  action: Action,
  jobId?: string,
  namespace?: string,
) {
  const userId = getUserIdFromRequest(request);
  if (!userId) throw new AuthError(401, 'Not authenticated');

  const perms = await getUserEffectivePermissions(userId);
  const allowed = canPerformAction(perms, {
    action,
    jobId,
    namespace,
  });
  if (!allowed) {
    throw new AuthError(403, `Forbidden: you don't have permission to ${action}`);
  }
}

/**
 * Wrap an API route handler with auth error handling.
 */
export function withErrorHandler(
  handler: (request: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<NextResponse>,
) {
  return async (request: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    try {
      return await handler(request, ctx);
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[api]', msg);
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  };
}

/** Build Nomad request headers including optional token */
export function nomadHeaders(settings: UserSettings): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (settings.nomad_token) {
    headers['X-Nomad-Token'] = settings.nomad_token;
  }
  return headers;
}

/** Build Consul request headers including optional token */
export function consulHeaders(settings: UserSettings): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (settings.consul_token) {
    headers['X-Consul-Token'] = settings.consul_token;
  }
  return headers;
}

/** Aggregate Consul health per service name */
export async function getConsulServiceHealth(
  settings: UserSettings,
): Promise<Record<string, string>> {
  const serviceHealth: Record<string, string> = {};
  try {
    const cr = await fetch(`${settings.consul_url}/v1/health/state/any`, {
      headers: consulHeaders(settings),
    });
    if (!cr.ok) return serviceHealth;
    const checks: Array<{ ServiceName: string; Status: string }> = await cr.json();
    for (const c of checks) {
      if (!c.ServiceName) continue;
      const name = c.ServiceName;
      const status = c.Status;
      if (status === 'critical') serviceHealth[name] = 'critical';
      else if (status === 'warning' && serviceHealth[name] !== 'critical') serviceHealth[name] = 'warning';
      else if (status === 'passing' && !serviceHealth[name]) serviceHealth[name] = 'passing';
    }
  } catch {
    // Consul unavailable — return empty map so callers degrade gracefully
  }
  return serviceHealth;
}

/** Catch-all response error handler to use in route catch blocks */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[api error]', msg);
  return NextResponse.json({ error: msg }, { status: 500 });
}
