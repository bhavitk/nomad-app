import { NextRequest, NextResponse } from 'next/server';
import { getSettingsForRequest, enforcePermission, nomadHeaders, errorResponse } from '@/lib/apiHelpers';

/**
 * GET /api/nomad/allocations/[allocId]/logs
 * Query params:
 *   task    - task name (required)
 *   type    - 'stdout' | 'stderr' (default: stdout)
 *   follow  - 'true' for SSE streaming, omit for snapshot
 *   offset  - byte offset (default 0)
 *   origin  - 'start' | 'end' (default: start)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ allocId: string }> },
) {
  const allocId = (await params).allocId;
  try {
    await enforcePermission(request, 'job:read');
    const settings = await getSettingsForRequest(request);

    const sp = request.nextUrl.searchParams;
    const task = sp.get('task') ?? '';
    const logType = sp.get('type') ?? 'stdout';
    const follow = sp.get('follow') === 'true';
    const offset = sp.get('offset') ?? '0';
    const origin = sp.get('origin') ?? 'start';

    const nomadUrl = new URL(
      `/v1/client/fs/logs/${allocId}`,
      settings.nomad_url,
    );
    nomadUrl.searchParams.set('task', task);
    nomadUrl.searchParams.set('type', logType);
    nomadUrl.searchParams.set('offset', offset);
    nomadUrl.searchParams.set('origin', origin);
    if (follow) nomadUrl.searchParams.set('follow', 'true');

    const nomadRes = await fetch(nomadUrl.toString(), {
      headers: nomadHeaders(settings),
    });
    if (!nomadRes.ok) throw new Error(await nomadRes.text());

    // Stream response body directly to client
    return new NextResponse(nomadRes.body, {
      headers: {
        'Content-Type': follow ? 'text/event-stream' : 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
