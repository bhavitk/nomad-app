import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const nomadUrl = request.nextUrl.searchParams.get('url');
  if (!nomadUrl) return new Response('Missing url query param', { status: 400 });

  const stream = new ReadableStream({
    async start(controller) {
      let index = 0;
      let isConnected = true;

      // Handle client disconnects to cleanly tear down the blocking query loop
      request.signal.addEventListener('abort', () => {
        isConnected = false;
      });

      const encoder = new TextEncoder();

      while (isConnected) {
        try {
          // Use blocking queries. If index > 0, Nomad will hold the connection until state changes or wait interval is reached.
          const res = await fetch(`${nomadUrl}/v1/jobs${index ? `?index=${index}&wait=1m` : ''}`, {
            signal: request.signal,
            // Keep-alive might be needed for long polling logic internally in node fetch
            cache: 'no-store'
          });
          
          if (!res.ok) throw new Error(`Nomad API returned ${res.status}`);
          
          const newIndex = res.headers.get('x-nomad-index');
          if (newIndex) {
            const parsedNewIndex = parseInt(newIndex, 10);
            
            // Only push data if the index actually advanced (meaning state mutated) or on first load (index=0)
            if (index === 0 || parsedNewIndex > index) {
              index = parsedNewIndex;
              const data = await res.text();
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            } else {
              // Timeout reached without changes, send a ping to keep SSE connection alive
              controller.enqueue(encoder.encode(`: ping\n\n`));
            }
          }
        } catch (err: any) {
          // If aborted due to client disconnect, gracefully break
          if (err.name === 'AbortError' || !isConnected) break;
          
          console.error('[SSE Jobs Stream] error:', err.message);
          controller.enqueue(encoder.encode(`event: error\ndata: ${err.message}\n\n`));
          // Wait before retrying to prevent hammering nomad on failure
          await new Promise(r => setTimeout(r, 5000));
        }
      }
      
      try {
        controller.close();
      } catch (e) {
        // stream might already be closed
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
