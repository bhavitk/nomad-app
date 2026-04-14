import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, AuthError } from '@/lib/auth';
import { getUserSettings, saveUserSettings } from '@/lib/serverSettings';
import { getUserIdFromRequest } from '@/lib/apiHelpers';

export async function GET(request: NextRequest) {
  try {
    const userId = getUserIdFromRequest(request);
    if (!userId) throw new AuthError(401, 'Not authenticated');
    const settings = await getUserSettings(userId);
    // Mask tokens in response — only return whether they are set
    return NextResponse.json({
      nomad_url: settings.nomad_url,
      consul_url: settings.consul_url,
      has_nomad_token: !!settings.nomad_token,
      has_consul_token: !!settings.consul_token,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAuth();
    const userId = getUserIdFromRequest(request);
    if (!userId) throw new AuthError(401, 'Not authenticated');

    const body = await request.json();
    const patch: Record<string, string> = {};
    if (typeof body.nomad_url === 'string') patch.nomad_url = body.nomad_url;
    if (typeof body.consul_url === 'string') patch.consul_url = body.consul_url;
    // Allow clearing tokens with empty string, or updating them
    if (typeof body.nomad_token === 'string') patch.nomad_token = body.nomad_token;
    if (typeof body.consul_token === 'string') patch.consul_token = body.consul_token;

    const updated = await saveUserSettings(userId, patch);
    return NextResponse.json({
      nomad_url: updated.nomad_url,
      consul_url: updated.consul_url,
      has_nomad_token: !!updated.nomad_token,
      has_consul_token: !!updated.consul_token,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
