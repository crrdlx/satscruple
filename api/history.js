// Returns every trade saved by /api/collect, oldest first.
import { redis, configured } from './_redis.js';

export async function GET() {
  if (!configured) return Response.json({ configured: false, trades: [] });
  try {
    const rows = await redis(['ZRANGE', 'satscruple:trades', '0', '-1']);
    const trades = rows.map(m => {
      const [id, time, price, quantity, side] = m.split('|');
      return { id, time, price, quantity, side };
    });
    return Response.json({ configured: true, trades }, {
      headers: { 'cache-control': 'public, s-maxage=30, stale-while-revalidate=120', 'access-control-allow-origin': '*' }
    });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}