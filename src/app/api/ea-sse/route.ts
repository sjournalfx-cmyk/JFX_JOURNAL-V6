
import { NextRequest, NextResponse } from 'next/server';
import { eaEvents } from '@/lib/ea/events';

export const dynamic = 'force-dynamic';


export async function GET(req: NextRequest) {
  const syncKey = req.nextUrl.searchParams.get('syncKey');

  if (!syncKey) {
    return new NextResponse('Missing syncKey', { status: 400 });
  }

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      // Send initial connection message
      const initMsg = `data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`;
      controller.enqueue(encoder.encode(initMsg));

      // Listener for updates
      const onUpdate = (data: any) => {
        if (data.syncKey === syncKey) {
          const msg = `data: ${JSON.stringify({ type: 'update', data: data.payload })}\n\n`;
          controller.enqueue(encoder.encode(msg));
        }
      };

      // Listener for heartbeat
      const onHeartbeat = (data: any) => {
        if (data.syncKey === syncKey) {
          const msg = `data: ${JSON.stringify({ type: 'heartbeat', timestamp: data.timestamp })}\n\n`;
          controller.enqueue(encoder.encode(msg));
        }
      };

      eaEvents?.on('update', onUpdate);
      eaEvents?.on('heartbeat', onHeartbeat);

      // Keep-alive interval
      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': keep-alive\n\n'));
        } catch (e) {
          clearInterval(keepAlive);
        }
      }, 15000);

      // Cleanup on close
      req.signal.addEventListener('abort', () => {
        eaEvents?.off('update', onUpdate);
        eaEvents?.off('heartbeat', onHeartbeat);
        clearInterval(keepAlive);
        controller.close();
      });
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
