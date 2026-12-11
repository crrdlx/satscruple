// satscruple: same-origin proxy for Scruplex public market data (their API sends no CORS header).
export async function GET() {
  try {
    const r = await fetch('https://scruple.xyz/api/market', { headers: { accept: 'application/json' } });
    const body = await r.text();
    return new Response(body, {
      status: r.status,
      headers: {
        'content-type': 'application/json',
        // lets other sites (e.g. Satoshi Bitcoin Converter) read this feed
        'access-control-allow-origin': '*',
        // Vercel's edge cache shares one upstream call across viewers for 3s
        'cache-control': 'public, s-maxage=3, stale-while-revalidate=10'
      }
    });
  } catch {
    return Response.json({ error: 'Scruplex unreachable' }, { status: 502 });
  }
}
