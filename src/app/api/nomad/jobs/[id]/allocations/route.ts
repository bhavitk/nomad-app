import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, nomadHeaders, errorResponse } from '@/lib/apiHelpers';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  try {
    await enforcePermission(request, 'job:read', id);
    const settings = await getSettingsForRequest(request);
    const res = await fetch(`${settings.nomad_url}/v1/job/${id}/allocations`, {
      headers: nomadHeaders(settings),
    });
    if (!res.ok) throw new Error(await res.text());
    return NextResponse.json(await res.json());
  } catch (err) {
    return errorResponse(err);
  }
}
