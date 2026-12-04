import { getServerSession } from 'next-auth';
import { authOptions } from '@/src/lib/auth';
import { getDb } from '@/src/lib/db';
import { fetchNewNotifications } from '@/src/lib/notification-stream';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return new Response('Database not configured', { status: 500 });
  }

  const sql = getDb();

  let lastCheck = new Date().toISOString();
  const sentIds = new Set<string>();

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const send = (data: string) => {
        try {
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch {
          clearInterval(interval);
        }
      };

      send(JSON.stringify({ type: 'connected', message: 'SSE connected' }));

      const interval = setInterval(async () => {
        try {
          const { fresh, nextCursor } = await fetchNewNotifications(sql, lastCheck, sentIds);

          for (const notif of fresh) {
            send(JSON.stringify({ type: 'notification', data: notif }));
          }

          lastCheck = nextCursor;
        } catch (err) {
          console.error('[SSE] Polling error:', err);
        }
      }, 4000);

      req.signal.addEventListener('abort', () => {
        clearInterval(interval);
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
