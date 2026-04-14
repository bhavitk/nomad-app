import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, createUser, AuthError, hashPassword } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';
import { getUserIdFromRequest } from '@/lib/apiHelpers';

export async function GET(request: NextRequest) {
  try {
    const userId = getUserIdFromRequest(request);
    if (!userId) throw new AuthError(401, 'Not authenticated');
    await requireAdmin();
    const users = await query<{
      id: string;
      email: string;
      name: string;
      is_active: boolean;
      created_at: string;
    }>(
      `SELECT id, email, name, is_active, created_at FROM users ORDER BY created_at DESC`,
    );
    return NextResponse.json(users);
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const { email, name, password } = await request.json();
    if (!email || !name || !password) {
      return NextResponse.json({ error: 'email, name and password are required' }, { status: 400 });
    }
    const user = await createUser(email, name, password);
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin();
    const { id, name, email, is_active, password } = await request.json();
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    if (name) { fields.push(`name = $${idx++}`); values.push(name); }
    if (email) { fields.push(`email = $${idx++}`); values.push(email); }
    if (typeof is_active === 'boolean') { fields.push(`is_active = $${idx++}`); values.push(is_active); }
    if (password) { fields.push(`password_hash = $${idx++}`); values.push(await hashPassword(password)); }
    fields.push(`updated_at = NOW()`);
    values.push(id);

    const user = await queryOne<{ id: string; email: string; name: string }>(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, email, name`,
      values,
    );
    return NextResponse.json(user);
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
    await query(`DELETE FROM users WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
