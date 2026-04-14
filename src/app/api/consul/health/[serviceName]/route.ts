import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, consulHeaders, errorResponse } from '@/lib/apiHelpers';

export async function GET(request: NextRequest, { params }: { params: Promise<{ serviceName: string }> }) {
  const serviceName = (await params).serviceName;
  try {
    await enforcePermission(request, 'job:read');
    const settings = await getSettingsForRequest(request);

    const res = await fetch(`${settings.consul_url}/v1/health/service/${serviceName}`, {
      headers: consulHeaders(settings),
    });
    if (!res.ok) throw new Error(await res.text());
    return NextResponse.json(await res.json());
  } catch (err) {
    return errorResponse(err);
  }
}
