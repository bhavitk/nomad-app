import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, nomadHeaders, errorResponse } from '@/lib/apiHelpers';

export async function GET(request: NextRequest, { params }: { params: Promise<{ allocId: string }> }) {
  const allocId = (await params).allocId;
  try {
    await enforcePermission(request, 'job:read');
    const settings = await getSettingsForRequest(request);
    const path = request.nextUrl.searchParams.get('path') || '/';
    const action = request.nextUrl.searchParams.get('action') || 'ls';

    if (action === 'cat') {
      const res = await fetch(
        `${settings.nomad_url}/v1/client/fs/cat/${allocId}?path=${encodeURIComponent(path)}`,
        { headers: nomadHeaders(settings) },
      );
      if (!res.ok) throw new Error(await res.text());
      const body = await res.text();
      return new NextResponse(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    } else {
      const res = await fetch(
        `${settings.nomad_url}/v1/client/fs/ls/${allocId}?path=${encodeURIComponent(path)}`,
        { headers: nomadHeaders(settings) },
      );
      if (!res.ok) throw new Error(await res.text());
      return NextResponse.json(await res.json());
    }
  } catch (err) {
    return errorResponse(err);
  }
}
