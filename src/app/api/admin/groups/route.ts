import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';

export async function GET() {
  try {
    await requireAdmin();
    const groups = await query<{
      id: string;
      name: string;
      description: string | null;
      member_count: number;
      created_at: string;
    }>(
      `SELECT g.id, g.name, g.description, g.created_at,
              COUNT(gm.user_id)::int AS member_count
       FROM groups g
       LEFT JOIN group_members gm ON gm.group_id = g.id
       GROUP BY g.id ORDER BY g.created_at DESC`,
    );
    return NextResponse.json(groups);
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const { name, description } = await request.json();
    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });
    const group = await queryOne<{ id: string; name: string }>(
      `INSERT INTO groups (name, description) VALUES ($1, $2) RETURNING id, name, description`,
      [name, description ?? null],
    );
    return NextResponse.json(group, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin();
    const { id, name, description, add_users, remove_users, add_roles, remove_roles } =
      await request.json();
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    if (name) {
      await query(`UPDATE groups SET name=$1, description=$2, updated_at=NOW() WHERE id=$3`, [
        name,
        description ?? null,
        id,
      ]);
    }
    if (Array.isArray(add_users)) {
      for (const uid of add_users) {
        await query(
          `INSERT INTO group_members(group_id, user_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,
          [id, uid],
        );
      }
    }
    if (Array.isArray(remove_users)) {
      for (const uid of remove_users) {
        await query(`DELETE FROM group_members WHERE group_id=$1 AND user_id=$2`, [id, uid]);
      }
    }
    if (Array.isArray(add_roles)) {
      for (const rid of add_roles) {
        await query(
          `INSERT INTO group_roles(group_id, role_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,
          [id, rid],
        );
      }
    }
    if (Array.isArray(remove_roles)) {
      for (const rid of remove_roles) {
        await query(`DELETE FROM group_roles WHERE group_id=$1 AND role_id=$2`, [id, rid]);
      }
    }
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
    await query(`DELETE FROM groups WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
