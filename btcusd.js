// satscruple: BTC/USD spot price for the approximate dollar figures.
// Tries CryptoCompare first, then mempool.space, then Coinbase. Cached 60s at Vercel's edge.
const sources = [
  ['https://min-api.cryptocompare.com/data/price?fsym=BTC&tsyms=USD', d => d.USD],
  ['https://mempool.space/api/v1/prices', d => d.USD],
  ['https://api.coinbase.com/v2/prices/BTC-USD/spot', d => d.data.amount]
];

export async function GET() {
  for (const [url, pick] of sources) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' } });
      if (!r.ok) continue;
      const usd = parseFloat(pick(await r.json()));
      if (usd > 0) {
        return Response.json(
          { usd, source: new URL(url).hostname, time: new Date().toISOString() },
          { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300' } }
        );
      }
    } catch { /* try the next source */ }
  }
  return Response.json({ error: 'BTC price unavailable' }, { status: 502 });
}
