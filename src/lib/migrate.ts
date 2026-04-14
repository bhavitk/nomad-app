#!/usr/bin/env node
/**
 * Run database migrations and seed initial data.
 * Usage:  npm run migrate
 *
 * Environment overrides for the default admin account:
 *   ADMIN_EMAIL    (default: admin@localhost)
 *   ADMIN_NAME     (default: Administrator)
 *   ADMIN_PASSWORD (default: admin)
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import bcrypt from 'bcryptjs';
import { pool } from './db';

const ADMIN_EMAIL    = process.env.ADMIN_EMAIL    ?? 'admin@admin.com';
const ADMIN_NAME     = process.env.ADMIN_NAME     ?? 'Administrator';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin';

async function migrate() {
  const sql = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // ── 1. Apply schema ──────────────────────────────────────────────────────
    await client.query(sql);
    console.log('✅  Schema applied');

    // ── 2. Seed: Admin role ──────────────────────────────────────────────────
    await client.query(`
      INSERT INTO roles (name, description, is_everyone)
      VALUES ('Admin', 'Full access to everything', FALSE)
      ON CONFLICT (name) DO NOTHING
    `);

    // Grant the Admin role every action on every namespace / job
    await client.query(`
      INSERT INTO permissions (role_id, action, effect, namespaces, job_patterns, denied_jobs)
      SELECT id, 'admin:*', 'allow', '["*"]', '["*"]', '[]'
      FROM   roles WHERE name = 'Admin'
      ON CONFLICT DO NOTHING
    `);
    await client.query(`
      INSERT INTO permissions (role_id, action, effect, namespaces, job_patterns, denied_jobs)
      SELECT id, '*', 'allow', '["*"]', '["*"]', '[]'
      FROM   roles WHERE name = 'Admin'
      ON CONFLICT DO NOTHING
    `);
    console.log('✅  Admin role seeded');

    // ── 3. Seed: Default admin user (skip if already exists) ─────────────────
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [ADMIN_EMAIL],
    );

    if (existing.rowCount === 0) {
      const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO users (email, name, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [ADMIN_EMAIL, ADMIN_NAME, hash],
      );
      const userId = inserted.rows[0].id;

      // Assign the new user to the Admin role
      await client.query(
        `INSERT INTO user_roles (user_id, role_id)
         SELECT $1, id FROM roles WHERE name = 'Admin'
         ON CONFLICT DO NOTHING`,
        [userId],
      );

      console.log(`✅  Default admin user created`);
      console.log(`    Email   : ${ADMIN_EMAIL}`);
      console.log(`    Password: ${ADMIN_PASSWORD}`);
      console.log('⚠️   Change the admin password after first login!');
    } else {
      console.log(`ℹ️   User "${ADMIN_EMAIL}" already exists — skipping seed`);
    }

    await client.query('COMMIT');
    console.log('✅  Migration complete');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌  Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
