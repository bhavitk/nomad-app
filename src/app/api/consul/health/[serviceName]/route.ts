import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ serviceName: string }> }) {
  const serviceName = (await params).serviceName;
  const consulUrl = request.headers.get('x-consul-url');
  if (!consulUrl) return NextResponse.json({ error: 'Missing x-consul-url header' }, { status: 400 });

  try {
    const res = await fetch(`${consulUrl}/v1/health/service/${serviceName}`);
    if (!res.ok) throw new Error(await res.text());
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
