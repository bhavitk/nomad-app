import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, nomadHeaders, errorResponse } from '@/lib/apiHelpers';

/** POST /api/nomad/jobs/[id]/plan
 * Body: { job: object } → returns Nomad plan diff
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = (await params).id;
  try {
    await enforcePermission(request, 'job:edit', id);
    const settings = await getSettingsForRequest(request);
    const body = await request.json();

    const planRes = await fetch(`${settings.nomad_url}/v1/job/${id}/plan`, {
      method: 'POST',
      headers: nomadHeaders(settings),
      body: JSON.stringify({ Job: body.job, Diff: true }),
    });
    if (!planRes.ok) throw new Error(await planRes.text());
    return NextResponse.json(await planRes.json());
  } catch (err) {
    return errorResponse(err);
  }
}
