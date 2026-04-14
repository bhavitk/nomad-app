import { query, queryOne } from './db';

export interface UserSettings {
  nomad_url: string;
  consul_url: string;
  nomad_token: string;
  consul_token: string;
}

const DEFAULT_SETTINGS: UserSettings = {
  nomad_url: process.env.NOMAD_ADDR ?? 'http://localhost:4646',
  consul_url: process.env.CONSUL_HTTP_ADDR ?? 'http://localhost:8500',
  nomad_token: process.env.NOMAD_TOKEN ?? '',
  consul_token: process.env.CONSUL_TOKEN ?? '',
};

// ─── In-memory cache ──────────────────────────────────────────────────────────
// Key: userId → { settings, expiresAt (ms timestamp) }
const CACHE_TTL_MS = 60_000; // 60 seconds

interface CacheEntry {
  settings: UserSettings;
  expiresAt: number;
}

const settingsCache = new Map<string, CacheEntry>();

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Get settings for a user. Returns from cache if not expired, otherwise
 * fetches from DB and caches the result.
 * Falls back to env-var defaults if the user has no row in user_settings.
 */
export async function getUserSettings(userId: string): Promise<UserSettings> {
  const cached = settingsCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.settings;
  }

  const row = await queryOne<UserSettings>(
    `SELECT nomad_url, consul_url, nomad_token, consul_token
     FROM user_settings WHERE user_id = $1`,
    [userId],
  );

  const settings: UserSettings = row
    ? {
        nomad_url: row.nomad_url || DEFAULT_SETTINGS.nomad_url,
        consul_url: row.consul_url || DEFAULT_SETTINGS.consul_url,
        nomad_token: row.nomad_token || DEFAULT_SETTINGS.nomad_token,
        consul_token: row.consul_token || DEFAULT_SETTINGS.consul_token,
      }
    : { ...DEFAULT_SETTINGS };

  settingsCache.set(userId, { settings, expiresAt: Date.now() + CACHE_TTL_MS });
  return settings;
}

/**
 * Persist settings for a user and invalidate their cache entry.
 */
export async function saveUserSettings(
  userId: string,
  patch: Partial<UserSettings>,
): Promise<UserSettings> {
  const current = await getUserSettings(userId);
  const updated: UserSettings = { ...current, ...patch };

  await query(
    `INSERT INTO user_settings (user_id, nomad_url, consul_url, nomad_token, consul_token, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (user_id) DO UPDATE
       SET nomad_url    = EXCLUDED.nomad_url,
           consul_url   = EXCLUDED.consul_url,
           nomad_token  = EXCLUDED.nomad_token,
           consul_token = EXCLUDED.consul_token,
           updated_at   = NOW()`,
    [userId, updated.nomad_url, updated.consul_url, updated.nomad_token, updated.consul_token],
  );

  // Invalidate cache so next read fetches fresh data
  settingsCache.delete(userId);
  return updated;
}

/** Manually invalidate the cache for a user (e.g. after logout) */
export function invalidateSettingsCache(userId: string) {
  settingsCache.delete(userId);
}
