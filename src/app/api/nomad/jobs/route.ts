import { NextRequest, NextResponse } from 'next/server';
import {
  getSettingsForRequest,
  enforcePermission,
  nomadHeaders,
  getConsulServiceHealth,
  errorResponse,
} from '@/lib/apiHelpers';

export async function GET(request: NextRequest) {
  try {
    await enforcePermission(request, 'job:read');
    const settings = await getSettingsForRequest(request);

    const res = await fetch(`${settings.nomad_url}/v1/jobs`, {
      headers: nomadHeaders(settings),
    });
    if (!res.ok) throw new Error(await res.text());
    let jobs = await res.json();

    // Enrich with Consul health
    if (settings.consul_url) {
      const serviceHealth = await getConsulServiceHealth(settings);
      jobs = jobs.map((job: Record<string, unknown>) => ({
        ...job,
        ConsulHealth: serviceHealth[job.Name as string] || serviceHealth[job.ID as string] || null,
      }));
    }

    return NextResponse.json(jobs);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await enforcePermission(request, 'job:submit');
    const settings = await getSettingsForRequest(request);
    const body = await request.json();

    // body.hcl: raw HCL string (with optional Variables)
    // body.json: pre-parsed JSON job spec
    // body.variables: key-value string for HCL variables

    let jobJson: Record<string, unknown>;

    if (body.hcl) {
      // Parse HCL → JSON via Nomad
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

    const postRes = await fetch(`${settings.nomad_url}/v1/jobs`, {
      method: 'POST',
      headers: nomadHeaders(settings),
      body: JSON.stringify({ Job: jobJson }),
    });
    if (!postRes.ok) throw new Error(await postRes.text());
    return NextResponse.json(await postRes.json());
  } catch (err) {
    return errorResponse(err);
  }
}
