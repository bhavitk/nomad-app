import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const nomadUrl = request.headers.get('x-nomad-url');
  const consulUrl = request.headers.get('x-consul-url');

  if (!nomadUrl) return NextResponse.json({ error: 'Missing x-nomad-url header' }, { status: 400 });

  try {
    const res = await fetch(`${nomadUrl}/v1/jobs`);
    if (!res.ok) throw new Error(await res.text());
    let jobs = await res.json();
    
    // Attempt to enrich with Consul Checks
    if (consulUrl) {
      try {
         const cr = await fetch(`${consulUrl}/v1/health/state/any`);
         if (cr.ok) {
           const checks = await cr.json();
           // Maps service name to worst status
           const serviceHealth: Record<string, string> = {};
           checks.forEach((c: any) => {
              if (!c.ServiceName) return;
              const name = c.ServiceName;
              const status = c.Status; // passing, warning, critical
              
              if (status === 'critical') {
                  serviceHealth[name] = 'critical';
              } else if (status === 'warning' && serviceHealth[name] !== 'critical') {
                  serviceHealth[name] = 'warning';
              } else if (status === 'passing' && !serviceHealth[name]) {
                  serviceHealth[name] = 'passing';
              }
           });
           
           jobs = jobs.map((job: any) => ({
             ...job,
             ConsulHealth: serviceHealth[job.Name] || serviceHealth[job.ID] || null
           }));
         }
      } catch (e) {
         // ignore consul errors silently so jobs list still works even without consul availability
      }
    }
    return NextResponse.json(jobs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
