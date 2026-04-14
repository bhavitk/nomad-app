import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { query, queryOne } from './db';

const JWT_SECRET = process.env.JWT_SECRET ?? 'change-me-in-production-nomad-manager-secret';
const COOKIE_NAME = 'nm_session';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds

export interface JWTPayload {
  sub: string;   // user id
  email: string;
  name: string;
  isAdmin: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

// ─── Token helpers ────────────────────────────────────────────────────────────

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: COOKIE_MAX_AGE });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(COOKIE_NAME)?.value ?? null;
}

// ─── Auth helpers ─────────────────────────────────────────────────────────────

/** Get current user from the session cookie. Returns null if not authenticated. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = await getSessionToken();
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  return {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    isAdmin: payload.isAdmin,
  };
}

/** Require authentication — throws if not logged in. Use in API routes. */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, 'Not authenticated');
  return user;
}

/** Require admin — throws if not admin. */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (!user.isAdmin) throw new AuthError(403, 'Admin access required');
  return user;
}

// ─── User DB helpers ──────────────────────────────────────────────────────────

export async function findUserByEmail(email: string) {
  return queryOne<{
    id: string;
    email: string;
    name: string;
    password_hash: string;
    is_active: boolean;
    is_admin: boolean;
  }>(
    `SELECT u.id, u.email, u.name, u.password_hash, u.is_active,
            EXISTS(
              SELECT 1 FROM user_roles ur
              JOIN roles r ON r.id = ur.role_id
              WHERE ur.user_id = u.id AND r.name = 'Admin'
            ) AS is_admin
     FROM users u WHERE u.email = $1`,
    [email],
  );
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function createUser(email: string, name: string, plainPassword: string) {
  const hash = await hashPassword(plainPassword);
  const rows = await query<{ id: string; email: string; name: string }>(
    `INSERT INTO users (email, name, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, email, name`,
    [email, name, hash],
  );
  return rows[0];
}

// ─── Error class ─────────────────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
