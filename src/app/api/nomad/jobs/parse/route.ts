import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, nomadHeaders, errorResponse } from '@/lib/apiHelpers';

/** POST /api/nomad/jobs/parse
 * Body: { hcl: string } → returns parsed JSON job spec
 * Body: { job: object, reverse: true } → returns HCL string
 */
export async function POST(request: NextRequest) {
  try {
    await enforcePermission(request, 'job:read');
    const settings = await getSettingsForRequest(request);
    const body = await request.json();

    const parseRes = await fetch(`${settings.nomad_url}/v1/jobs/parse`, {
      method: 'POST',
      headers: nomadHeaders(settings),
      body: JSON.stringify({
        JobHCL: body.hcl ?? '',
        Variables: body.variables ?? '',
        Canonicalize: body.canonicalize ?? true,
      }),
    });
    if (!parseRes.ok) throw new Error(await parseRes.text());
    return NextResponse.json(await parseRes.json());
  } catch (err) {
    return errorResponse(err);
  }
}
