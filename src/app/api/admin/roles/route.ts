import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';
import { invalidatePermissionCache } from '@/lib/permissions';

export async function GET() {
  try {
    await requireAdmin();
    const roles = await query<{
      id: string;
      name: string;
      description: string | null;
      is_everyone: boolean;
      created_at: string;
    }>(`SELECT id, name, description, is_everyone, created_at FROM roles ORDER BY is_everyone DESC, name ASC`);

    // Fetch permissions for all roles
    const perms = await query<{
      id: string;
      role_id: string;
      action: string;
      effect: string;
      namespaces: string[];
      job_patterns: string[];
      denied_jobs: string[];
    }>(`SELECT id, role_id, action, effect, namespaces, job_patterns, denied_jobs FROM permissions`);

    const result = roles.map((r) => ({
      ...r,
      permissions: perms.filter((p) => p.role_id === r.id),
    }));
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const { name, description, permissions } = await request.json();
    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });

    const role = await queryOne<{ id: string }>(
      `INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING id, name, description`,
      [name, description ?? null],
    );
    if (!role) throw new Error('Failed to create role');

    if (Array.isArray(permissions)) {
      for (const p of permissions) {
        await query(
          `INSERT INTO permissions (role_id, action, effect, namespaces, job_patterns, denied_jobs)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            role.id,
            p.action,
            p.effect ?? 'allow',
            JSON.stringify(p.namespaces ?? ['*']),
            JSON.stringify(p.job_patterns ?? ['*']),
            JSON.stringify(p.denied_jobs ?? []),
          ],
        );
      }
    }
    return NextResponse.json(role, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin();
    const { id, name, description, permissions } = await request.json();
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    if (name) {
      await query(
        `UPDATE roles SET name=$1, description=$2, updated_at=NOW() WHERE id=$3`,
        [name, description ?? null, id],
      );
    }

    if (Array.isArray(permissions)) {
      // Replace permissions wholesale
      await query(`DELETE FROM permissions WHERE role_id = $1`, [id]);
      for (const p of permissions) {
        await query(
          `INSERT INTO permissions (role_id, action, effect, namespaces, job_patterns, denied_jobs)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            p.action,
            p.effect ?? 'allow',
            JSON.stringify(p.namespaces ?? ['*']),
            JSON.stringify(p.job_patterns ?? ['*']),
            JSON.stringify(p.denied_jobs ?? []),
          ],
        );
      }
    }

    // Invalidate permission cache for all users who have this role
    const affected = await query<{ user_id: string }>(
      `SELECT DISTINCT gm.user_id FROM group_roles gr
       JOIN group_members gm ON gm.group_id = gr.group_id
       WHERE gr.role_id = $1
       UNION
       SELECT user_id FROM user_roles WHERE role_id = $1`,
      [id],
    );
    for (const { user_id } of affected) invalidatePermissionCache(user_id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const role = await queryOne<{ is_everyone: boolean }>(
      `SELECT is_everyone FROM roles WHERE id=$1`,
      [id],
    );
    if (role?.is_everyone) {
      return NextResponse.json({ error: 'Cannot delete the Everyone role' }, { status: 400 });
    }
    await query(`DELETE FROM roles WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
