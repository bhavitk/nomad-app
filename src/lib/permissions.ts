import { query } from './db';

// ─── Types ────────────────────────────────────────────────────────────────────

export type Action =
  | 'job:read'
  | 'job:submit'
  | 'job:stop'
  | 'job:purge'
  | 'job:edit'
  | 'admin:users'
  | 'admin:groups'
  | 'admin:roles'
  | 'admin:*'
  | string;

export type Effect = 'allow' | 'deny';

export interface Permission {
  id: string;
  role_id: string;
  action: Action;
  effect: Effect;
  namespaces: string[];   // glob patterns, e.g. ['*'] or ['prod', 'staging']
  job_patterns: string[]; // glob patterns, e.g. ['*'] or ['web-*', 'api-*']
  denied_jobs: string[];  // explicit deny overrides
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  is_everyone: boolean;
  permissions: Permission[];
}

export interface EffectivePermissions {
  roles: Role[];
}

// ─── Cache ────────────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 30_000;
interface CacheEntry { perms: EffectivePermissions; expiresAt: number }
const permCache = new Map<string, CacheEntry>();

export function invalidatePermissionCache(userId: string) {
  permCache.delete(userId);
}

// ─── DB queries ───────────────────────────────────────────────────────────────

export async function getUserEffectivePermissions(
  userId: string,
): Promise<EffectivePermissions> {
  const cached = permCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.perms;

  // Fetch roles via direct assignment OR group membership, PLUS the Everyone role
  const roles = await query<{
    id: string;
    name: string;
    description: string | null;
    is_everyone: boolean;
  }>(
    `SELECT DISTINCT r.id, r.name, r.description, r.is_everyone
     FROM roles r
     WHERE r.is_everyone = TRUE
     UNION
     SELECT r.id, r.name, r.description, r.is_everyone
     FROM roles r
     JOIN user_roles ur ON ur.role_id = r.id AND ur.user_id = $1
     UNION
     SELECT r.id, r.name, r.description, r.is_everyone
     FROM roles r
     JOIN group_roles gr ON gr.role_id = r.id
     JOIN group_members gm ON gm.group_id = gr.group_id AND gm.user_id = $1`,
    [userId],
  );

  // Fetch permissions for all found roles in one query
  const roleIds = roles.map((r) => r.id);
  const permsRows =
    roleIds.length > 0
      ? await query<{
          id: string;
          role_id: string;
          action: Action;
          effect: Effect;
          namespaces: string[];
          job_patterns: string[];
          denied_jobs: string[];
        }>(
          `SELECT id, role_id, action, effect, namespaces, job_patterns, denied_jobs
           FROM permissions WHERE role_id = ANY($1::uuid[])`,
          [roleIds],
        )
      : [];

  const fullRoles: Role[] = roles.map((r) => ({
    ...r,
    permissions: permsRows.filter((p) => p.role_id === r.id),
  }));

  const perms: EffectivePermissions = { roles: fullRoles };
  permCache.set(userId, { perms, expiresAt: Date.now() + CACHE_TTL_MS });
  return perms;
}

// ─── Glob matcher ─────────────────────────────────────────────────────────────

function matchesGlob(pattern: string, value: string): boolean {
  if (pattern === '*') return true;
  // Simple * wildcard support
  const regex = new RegExp('^' + pattern.replace(/[-[\]{}()+?.,\\^$|#\s]/g, '\\$&').replace(/\*/g, '.*') + '$');
  return regex.test(value);
}

function matchesAnyGlob(patterns: string[], value: string): boolean {
  return patterns.some((p) => matchesGlob(p, value));
}

// ─── Permission check ─────────────────────────────────────────────────────────

export interface AccessContext {
  action: Action;
  jobId?: string;
  namespace?: string;
}

/**
 * Determines if a user can perform an action.
 * Resolution order (most specific wins via explicit deny):
 *   1. Explicit deny in any role → denied
 *   2. Explicit allow in any role → allowed
 *   3. No matching rule → denied
 */
export function canPerformAction(
  perms: EffectivePermissions,
  ctx: AccessContext,
): boolean {
  const { action, jobId = '*', namespace = 'default' } = ctx;

  // admin:* implies all admin:X actions
  const isAdminAction = action.startsWith('admin:');

  let hasAllow = false;

  for (const role of perms.roles) {
    for (const perm of role.permissions) {
      const actionMatches =
        perm.action === action ||
        (isAdminAction && perm.action === 'admin:*');

      if (!actionMatches) continue;

      const namespaceMatches = matchesAnyGlob(perm.namespaces, namespace);
      const jobMatches = matchesAnyGlob(perm.job_patterns, jobId);

      // Explicit job deny check
      if (jobId !== '*' && matchesAnyGlob(perm.denied_jobs, jobId)) {
        return false; // explicit deny wins immediately
      }

      if (namespaceMatches && jobMatches) {
        if (perm.effect === 'deny') return false;
        if (perm.effect === 'allow') hasAllow = true;
      }
    }
  }

  return hasAllow;
}
