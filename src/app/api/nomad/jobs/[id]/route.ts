import { NextRequest, NextResponse } from 'next/server';
import {
  getSettingsForRequest,
  enforcePermission,
  nomadHeaders,
  getConsulServiceHealth,
  errorResponse,
} from '@/lib/apiHelpers';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  try {
    await enforcePermission(request, 'job:read', id);
    const settings = await getSettingsForRequest(request);

    const res = await fetch(`${settings.nomad_url}/v1/job/${id}`, {
      headers: nomadHeaders(settings),
    });
    if (!res.ok) throw new Error(await res.text());
    let jobData = await res.json();

    const serviceHealth = await getConsulServiceHealth(settings);
    jobData.ConsulHealth = serviceHealth[jobData.Name] || serviceHealth[jobData.ID] || null;

    return NextResponse.json(jobData);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const purge = request.nextUrl.searchParams.get('purge') === 'true';
  try {
    await enforcePermission(request, purge ? 'job:purge' : 'job:stop', id);
    const settings = await getSettingsForRequest(request);

    const url = `${settings.nomad_url}/v1/job/${id}${purge ? '?purge=true' : ''}`;
    const res = await fetch(url, { method: 'DELETE', headers: nomadHeaders(settings) });
    if (!res.ok) throw new Error(await res.text());
    return NextResponse.json(await res.json());
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  try {
    await enforcePermission(request, 'job:submit', id);
    const settings = await getSettingsForRequest(request);

    const getRes = await fetch(`${settings.nomad_url}/v1/job/${id}`, {
      headers: nomadHeaders(settings),
    });
    if (!getRes.ok) throw new Error(`Failed to fetch job definition: ${await getRes.text()}`);
    const jobData = await getRes.json();
    jobData.Stop = false;

    const postRes = await fetch(`${settings.nomad_url}/v1/jobs`, {
      method: 'POST',
      headers: nomadHeaders(settings),
      body: JSON.stringify({ Job: jobData }),
    });
    if (!postRes.ok) throw new Error(`Failed to start job: ${await postRes.text()}`);
    return NextResponse.json(await postRes.json());
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  try {
    await enforcePermission(request, 'job:edit', id);
    const settings = await getSettingsForRequest(request);
    const body = await request.json();

    let jobJson: Record<string, unknown>;

    if (body.hcl) {
      const parseRes = await fetch(`${settings.nomad_url}/v1/jobs/parse`, {
        method: 'POST',
        headers: nomadHeaders(settings),
        body: JSON.stringify({
          JobHCL: body.hcl,
          Variables: body.variables ?? '',
          Canonicalize: true,
        }),
      });
      if (!parseRes.ok) throw new Error(await parseRes.text());
      jobJson = await parseRes.json();
    } else if (body.job) {
      jobJson = body.job;
    } else {
      return NextResponse.json({ error: 'Provide either hcl or job field' }, { status: 400 });
    }

    const putRes = await fetch(`${settings.nomad_url}/v1/jobs`, {
      method: 'POST',
      headers: nomadHeaders(settings),
      body: JSON.stringify({ Job: jobJson }),
    });
    if (!putRes.ok) throw new Error(await putRes.text());
    return NextResponse.json(await putRes.json());
  } catch (err) {
    return errorResponse(err);
  }
}
