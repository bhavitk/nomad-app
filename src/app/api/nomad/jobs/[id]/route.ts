import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const nomadUrl = request.headers.get('x-nomad-url');
  if (!nomadUrl) return NextResponse.json({ error: 'Missing config header' }, { status: 400 });

  try {
    const res = await fetch(`${nomadUrl}/v1/job/${id}`);
    if (!res.ok) throw new Error(await res.text());
    let jobData = await res.json();

    const consulUrl = request.headers.get('x-consul-url');
    if (consulUrl) {
      try {
        const cr = await fetch(`${consulUrl}/v1/health/state/any`);
        if (cr.ok) {
           const checks = await cr.json();
           const serviceHealth: Record<string, string> = {};
           checks.forEach((c: any) => {
              if (!c.ServiceName) return;
              const name = c.ServiceName;
              const status = c.Status;
              if (status === 'critical') serviceHealth[name] = 'critical';
              else if (status === 'warning' && serviceHealth[name] !== 'critical') serviceHealth[name] = 'warning';
              else if (status === 'passing' && !serviceHealth[name]) serviceHealth[name] = 'passing';
           });
           jobData.ConsulHealth = serviceHealth[jobData.Name] || serviceHealth[jobData.ID] || null;
        }
      } catch (e) {}
    }

    return NextResponse.json(jobData);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const nomadUrl = request.headers.get('x-nomad-url');
  const searchParams = request.nextUrl.searchParams;
  const purge = searchParams.get('purge') === 'true';
  
  if (!nomadUrl) return NextResponse.json({ error: 'Missing config header' }, { status: 400 });

  try {
    const url = `${nomadUrl}/v1/job/${id}${purge ? '?purge=true' : ''}`;
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok) throw new Error(await res.text());
    return NextResponse.json(await res.json());
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Emulate 'starting' a job just like the UI by fetching it, and reposting
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const nomadUrl = request.headers.get('x-nomad-url');
  if (!nomadUrl) return NextResponse.json({ error: 'Missing config header' }, { status: 400 });

  try {
    // 1. Fetch current job definition
    const getRes = await fetch(`${nomadUrl}/v1/job/${id}`);
    if (!getRes.ok) throw new Error(`Failed to fetch job definition: ${await getRes.text()}`);
    const jobData = await getRes.json();
    
    // Explicitly un-stop the job so Nomad actually evaluates and starts it!
    jobData.Stop = false;
    
    // 2. Re-register (POST to /v1/jobs)
    // The payload needs to be wrapped in a "Job" object
    const postRes = await fetch(`${nomadUrl}/v1/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Job: jobData }),
    });
    if (!postRes.ok) throw new Error(`Failed to start job: ${await postRes.text()}`);
    
    return NextResponse.json(await postRes.json());
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
