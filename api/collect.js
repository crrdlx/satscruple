// Saves every trade Scruplex currently lists (it only exposes the latest 100) into Redis.
// Call it on a schedule (e.g. cron-job.org every few minutes). Duplicates are ignored.
import { redis, configured } from './_redis.js';

export async function GET(request) {
  const secret = process.env.COLLECT_TOKEN;
  if (secret && new URL(request.url).searchParams.get('token') !== secret) {
    return new Response('forbidden', { status: 403 });
  }
  if (!configured) return Response.json({ error: 'database not configured' }, { status: 503 });
  try {
    const r = await fetch('https://scruple.xyz/api/market', { headers: { accept: 'application/json' } });
    if (!r.ok) return Response.json({ error: 'upstream HTTP ' + r.status }, { status: 502 });
    const d = await r.json();
    const rows = (d.trades || []).filter(t => t.id && t.time && t.price && t.quantity);
    if (!rows.length) return Response.json({ seen: 0, added: 0 });
    const cmd = ['ZADD', 'satscruple:trades', 'NX'];
    for (const t of rows) cmd.push(Number(t.id), [t.id, t.time, t.price, t.quantity, t.side].join('|'));
    const added = await redis(cmd);
    return Response.json({ seen: rows.length, added });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}