import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ allocId: string }> }) {
  const allocId = (await params).allocId;
  const nomadUrl = request.headers.get('x-nomad-url');
  
  if (!nomadUrl) return NextResponse.json({ error: 'Missing config header' }, { status: 400 });

  const path = request.nextUrl.searchParams.get('path') || '/';

  try {
    // Determine whether to list dir (ls) or read file (cat) base on ending with / or query params
    // Nomad uses /v1/client/fs/ls/:alloc_id?path=... for listing, and /v1/client/fs/cat/:alloc_id?path=... for reading.
    // However we have to decide. For simplicity, we'll try `/ls` first. If it's a file, we can fall back or the frontend specifies `?action=cat`.
    const action = request.nextUrl.searchParams.get('action') || 'ls';
    
    if (action === 'cat') {
      const res = await fetch(`${nomadUrl}/v1/client/fs/cat/${allocId}?path=${path}`);
      if (!res.ok) throw new Error(await res.text());
      const body = await res.text();
      return new NextResponse(body); // plain text
    } else {
      const res = await fetch(`${nomadUrl}/v1/client/fs/ls/${allocId}?path=${path}`);
      if (!res.ok) throw new Error(await res.text());
      return NextResponse.json(await res.json());
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
