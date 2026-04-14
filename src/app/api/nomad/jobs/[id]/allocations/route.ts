import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const nomadUrl = request.headers.get('x-nomad-url');
  if (!nomadUrl) return NextResponse.json({ error: 'Missing config header' }, { status: 400 });

  try {
    const res = await fetch(`${nomadUrl}/v1/job/${id}/allocations`);
    if (!res.ok) throw new Error(await res.text());
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
